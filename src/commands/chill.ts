import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type { CommandModule } from "../cli/router.js";
import { AxiError } from "../output/errors.js";
import { emitBlock, emitKV, print } from "../output/toon.js";
import { serverUrl } from "../server/runtime.js";
import { loadSession, sessionDir, updateSession } from "../session/store.js";
import type { Session } from "../session/types.js";
import { renderChill } from "../surface/chill.js";
import { chillFilePath, liveServerInfo, requireSession, root } from "./session-io.js";

export function writeChillFile(
  rootDir: string,
  sessionId: string,
  html: string,
): void {
  writeFileSync(join(sessionDir(rootDir, sessionId), "chill.html"), html, "utf8");
}

export function pauseSession(
  rootDir: string,
  sessionId: string,
  reason?: string,
): Session {
  let session: Session;
  try {
    session = loadSession(rootDir, sessionId);
  } catch {
    throw new AxiError(
      `session not found: ${sessionId}`,
      "run onlyness-axi list or start a new session",
    );
  }
  if (session.status === "ended") {
    throw new AxiError(
      "session already ended",
      "start a new session with onlyness-axi start",
    );
  }
  const trimmedReason = reason?.trim() ? reason.trim() : undefined;
  session = updateSession(rootDir, sessionId, (current) => {
    if (current.status === "ended") {
      throw new AxiError(
        "session already ended",
        "start a new session with onlyness-axi start",
      );
    }
    return {
      ...current,
      status: "paused",
      chillOfferedAt: null,
      ...(trimmedReason !== undefined ? { chillReason: trimmedReason } : {}),
      coachLog: [
        ...current.coachLog,
        {
          at: new Date().toISOString(),
          step: current.step,
          role: "system",
          text: trimmedReason
            ? `chill: paused — ${trimmedReason}`
            : "chill: paused — take a break and come back later",
        },
      ],
    };
  });
  writeChillFile(
    rootDir,
    session.id,
    renderChill(session, trimmedReason, { live: false, token: "" }),
  );
  return session;
}

export const chillCommand: CommandModule = {
  spec: {
    name: "chill",
    summary: "Pause the workshop — human takes a break (coach-offered)",
    args: [
      { name: "session", required: true, description: "session id" },
    ],
    flags: [
      {
        name: "reason",
        type: "string",
        description: "optional note shown on the chill page",
      },
    ],
    examples: [
      "onlyness-axi chill s-…",
      'onlyness-axi chill s-… --reason "attitude first, onlyness second"',
    ],
  },
  run(parsed) {
    const id = parsed.positionals[0]!;
    requireSession(id);
    const reason =
      typeof parsed.flags["reason"] === "string"
        ? parsed.flags["reason"]
        : undefined;
    const session = pauseSession(root(), id, reason);
    const chillFile = chillFilePath(session.id);
    const info = liveServerInfo(session.id);
    const url = info ? serverUrl(info) : "";

    print(
      emitKV([
        ["session", session.id],
        ["status", session.status],
        ["step", session.step],
        ...(url ? ([["url", url]] as Array<[string, string]>) : []),
        ["chillFile", chillFile],
      ]),
    );
    print(
      emitBlock("next", [
        `1. Open ${url || chillFile} (or run onlyness-axi view ${session.id})`,
        `2. onlyness-axi resume ${session.id} when they are ready`,
      ]),
    );
    return 0;
  },
};
