import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { CommandModule } from "../cli/router.js";
import { UsageError } from "../output/errors.js";
import { emitBlock, emitKV, print } from "../output/toon.js";
import { truncate } from "../output/truncate.js";
import { coachJobGuidance, nextCoachJob } from "../session/coach.js";
import { canAdvance, legacyStepLeft } from "../session/steps.js";
import { loadSession, sessionDir } from "../session/store.js";
import type { CoachEntry, Session } from "../session/types.js";
import { requireSession, root } from "./session-io.js";

type WaitEvent = "continue" | "note" | "help" | "status" | "timeout";

type Snapshot = {
  version: number;
  step: Session["step"];
  status: Session["status"];
  logLen: number;
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function snapshotOf(session: Session): Snapshot {
  return {
    version: session.version,
    step: session.step,
    status: session.status,
    logLen: session.coachLog.length,
  };
}

function isHelp(text: string): boolean {
  return /\b(help|stuck|need coach|i'?m lost)\b/i.test(text);
}

type FoundEvent = {
  event: WaitEvent;
  text: string;
  version: number;
};

function noteVersion(entry: CoachEntry, session: Session): number {
  if (typeof entry.version === "number" && entry.version > 0) return entry.version;
  return session.version;
}

function noteEvent(entries: CoachEntry[], session: Session): FoundEvent | null {
  if (entries.length === 0) return null;
  const version = Math.min(...entries.map((entry) => noteVersion(entry, session)));
  const batch = entries.filter((entry) => noteVersion(entry, session) === version);
  return {
    event: batch.some((entry) => isHelp(entry.text)) ? "help" : "note",
    text: batch.map((entry) => entry.text).join("\n"),
    version,
  };
}

function eventKey(found: FoundEvent): string {
  if (found.event === "note" || found.event === "help") {
    return `note:${found.version}`;
  }
  return found.event;
}

function earliest(events: FoundEvent[]): FoundEvent | null {
  if (events.length === 0) return null;
  return events.reduce((best, event) =>
    event.version < best.version ? event : best,
  );
}

function isPending(
  found: FoundEvent,
  since: number,
  done: ReadonlySet<string>,
): boolean {
  if (done.has(eventKey(found))) return false;
  if (found.version > since) return true;
  return found.version === since && done.size > 0;
}

function detectEvents(prev: Snapshot, session: Session): FoundEvent[] {
  const events: FoundEvent[] = [];
  if (session.step !== prev.step) {
    events.push({
      event: "continue",
      text: `Moved from ${prev.step} to ${session.step}.`,
      version: session.stepVersion ?? session.version,
    });
  }
  if (session.status !== prev.status) {
    events.push({
      event: "status",
      text: `Session is now ${session.status}.`,
      version: session.statusVersion ?? session.version,
    });
  }
  const note = noteEvent(
    session.coachLog.slice(prev.logLen).filter((entry) => entry.role === "human"),
    session,
  );
  if (note) events.push(note);
  return events;
}

function eventsSince(
  session: Session,
  since: number,
  done: ReadonlySet<string>,
): FoundEvent[] {
  const events: FoundEvent[] = [];
  const revised =
    session.coachLog.some((entry) => entry.text.startsWith("revised back to"));
  const left =
    session.previousStep ??
    (typeof session.stepVersion === "number" ? undefined : legacyStepLeft(session));
  const stepChanged =
    typeof session.stepVersion === "number"
      ? session.previousStep
        ? session.previousStep !== session.step
        : session.step !== "paradox" || revised
      : Boolean(left) || session.step !== "paradox" || revised;
  if (stepChanged) {
    events.push({
      event: "continue",
      text: left
        ? `Moved from ${left} to ${session.step}.`
        : `Moved to ${session.step}.`,
      version: session.stepVersion ?? session.version,
    });
  }
  const statusChanged =
    typeof session.statusVersion === "number"
      ? session.statusVersion > 1 || session.status !== "active"
      : session.status !== "active";
  if (statusChanged) {
    events.push({
      event: "status",
      text: `Session is now ${session.status}.`,
      version: session.statusVersion ?? session.version,
    });
  }
  const note = noteEvent(
    session.coachLog.filter((entry) => {
      if (entry.role !== "human") return false;
      const version = noteVersion(entry, session);
      if (done.has(`note:${version}`)) return false;
      return version > since || (version === since && done.size > 0);
    }),
    session,
  );
  if (note) events.push(note);
  return events;
}

function pendingSince(
  session: Session,
  since: number,
  done: ReadonlySet<string>,
): FoundEvent | null {
  return earliest(
    eventsSince(session, since, done).filter((event) =>
      isPending(event, since, done),
    ),
  );
}

function waitCursorPath(rootDir: string, id: string): string {
  return join(sessionDir(rootDir, id), "wait-cursor.json");
}

type WaitCursor = {
  version: number;
  done: string[];
};

function readWaitCursor(rootDir: string, id: string): WaitCursor | undefined {
  const path = waitCursorPath(rootDir, id);
  if (!existsSync(path)) return undefined;
  try {
    const raw = JSON.parse(readFileSync(path, "utf8")) as {
      version?: unknown;
      done?: unknown;
    };
    if (typeof raw.version !== "number" || !Number.isInteger(raw.version)) {
      return undefined;
    }
    const done = Array.isArray(raw.done)
      ? raw.done.filter((item): item is string => typeof item === "string")
      : [];
    return { version: raw.version, done };
  } catch {
    return undefined;
  }
}

function writeWaitCursor(
  rootDir: string,
  id: string,
  version: number,
  done: string[] = [],
): void {
  writeFileSync(
    waitCursorPath(rootDir, id),
    JSON.stringify(done.length > 0 ? { version, done } : { version }, null, 2),
    "utf8",
  );
}

function parseWaitSeconds(raw: unknown): number {
  if (raw === undefined || raw === null || raw === "") return 25;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || n > 300) {
    throw new UsageError(
      `invalid wait '${String(raw)}'`,
      "pass --wait as seconds from 0 to 300",
    );
  }
  return n;
}

export const waitCommand: CommandModule = {
  spec: {
    name: "wait",
    summary: "Wait until the human continues, notes, or asks for help",
    args: [{ name: "session", required: true, description: "session id" }],
    flags: [
      {
        name: "since",
        type: "string",
        description: "return immediately if session version is already past this",
      },
      {
        name: "wait",
        type: "string",
        default: "25",
        description: "seconds to wait before returning timeout",
      },
      {
        name: "full",
        type: "boolean",
        default: false,
        description: "disable truncation on the human event text",
      },
    ],
    examples: [
      "onlyness-axi wait only-7k2m",
      "onlyness-axi wait only-7k2m --since 4 --wait 25",
    ],
  },
  async run(parsed) {
    const id = parsed.positionals[0];
    const initial = requireSession(id);
    const waitSec = parseWaitSeconds(parsed.flags["wait"]);
    const full = Boolean(parsed.flags["full"]);
    const sinceRaw = parsed.flags["since"];
    let since: number | undefined;
    if (typeof sinceRaw === "string" && sinceRaw.trim()) {
      since = Number(sinceRaw);
      if (!Number.isInteger(since) || since < 0) {
        throw new UsageError(
          `invalid since '${sinceRaw}'`,
          "pass --since as a session version integer",
        );
      }
    }

    const rootDir = root();
    const saved = readWaitCursor(rootDir, initial.id);
    const cursor = since ?? saved?.version ?? 1;
    const done = new Set(
      saved && saved.version === cursor ? saved.done : [],
    );
    let session = initial;
    let found =
      session.version > cursor || done.size > 0
        ? pendingSince(session, cursor, done)
        : null;

    if (!found) {
      const prev = snapshotOf(session);
      const deadline = Date.now() + waitSec * 1000;
      while (!found && Date.now() < deadline) {
        await sleep(300);
        session = loadSession(rootDir, initial.id);
        found = earliest(
          detectEvents(prev, session).filter((event) =>
            isPending(event, cursor, done),
          ),
        );
      }
    }

    if (found) {
      const reported = new Set(done);
      reported.add(eventKey(found));
      const siblings = eventsSince(session, found.version, reported).some(
        (event) =>
          event.version === found.version && !reported.has(eventKey(event)),
      );
      writeWaitCursor(
        rootDir,
        session.id,
        found.version,
        siblings ? [...reported] : [],
      );
    }

    const gate = canAdvance(session);
    const job = nextCoachJob(session.coachBudget.used);
    const event = found?.event ?? "timeout";
    const rawText = found?.text ?? "No human continue, note, or help yet.";
    const text = full ? rawText : truncate(rawText, 280).text;
    const cursorVersion = found?.version ?? session.version;

    print(
      emitKV([
        ["session", session.id],
        ["event", event],
        ["step", session.step],
        ["status", session.status],
        ["version", String(cursorVersion)],
        ["gate", gate.ok ? "ready" : "blocked"],
        ["gateReason", gate.reason ?? ""],
        ["coachBudgetUsed", `${session.coachBudget.used}/${session.coachBudget.max}`],
        ["coachJob", job ?? "exhausted"],
        ["coachJobGuidance", coachJobGuidance(session.step, job)],
        ["text", text],
      ]),
    );

    const nextLines: string[] = [];
    if (event === "timeout") {
      nextLines.push(`1. onlyness-axi wait ${session.id} --since ${cursorVersion}`);
      nextLines.push(`2. onlyness-axi status ${session.id}`);
    } else if (event === "help" || event === "note") {
      nextLines.push(`1. onlyness-axi coach ${session.id} --text "…"`);
      nextLines.push(`2. onlyness-axi wait ${session.id} --since ${cursorVersion}`);
    } else if (gate.ok && session.step !== "done") {
      nextLines.push(`1. onlyness-axi advance ${session.id}`);
      nextLines.push(`2. onlyness-axi wait ${session.id} --since ${cursorVersion}`);
    } else if (session.step === "done") {
      nextLines.push(`1. onlyness-axi pitch ${session.id} --open`);
      nextLines.push(`2. onlyness-axi result ${session.id}`);
    } else {
      nextLines.push(`1. onlyness-axi status ${session.id}`);
      nextLines.push(`2. onlyness-axi wait ${session.id} --since ${cursorVersion}`);
    }
    print(emitBlock("next", nextLines));
    return 0;
  },
};
