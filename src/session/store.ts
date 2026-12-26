import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { legacyStepLeft } from "./steps.js";
import type {
  CoachEntry,
  EntryKind,
  PitchSatisfaction,
  Session,
  StepId,
  WorkedExample,
} from "./types.js";

export class SessionConflictError extends Error {
  constructor(id: string, expected: number, actual: number) {
    super(
      `session version conflict for ${id}: expected ${expected}, found ${actual}`,
    );
    this.name = "SessionConflictError";
  }
}

const ROOT_NAME = ".onlyness";

export const DEFAULT_WORKED_EXAMPLE: WorkedExample = {
  name: "Carvana",
  stand:
    "Buyers hiring for a used car without the lot-lot ritual: distrust, time sink, opaque pricing.",
  axisLeft: "Sketchy lot",
  axisRight: "Friendly low-price lot",
  rivals: [
    { label: "Budget Auto", x: 34 },
    { label: "Metro Motors", x: 58 },
    { label: "Honest Bob’s", x: 76 },
  ],
  axisPointX: 82,
  offAxisLabel: "Car vending tower",
  offAxisX: 66,
  offAxisY: 84,
  statement: "I am the only car retailer that sells cars from a vending machine",
};

export function emptySatisfaction(): PitchSatisfaction {
  return {
    stand: false,
    axis: false,
    off_axis: false,
    onlyness: false,
    statement: false,
  };
}

export function onlynessRoot(cwd = process.cwd()): string {
  return join(cwd, ROOT_NAME);
}

export function sessionDir(rootDir: string, id: string): string {
  return join(rootDir, id);
}

function slug(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(4);
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[bytes[i]! % alphabet.length];
  }
  return `only-${suffix}`;
}

export function randomToken(): string {
  return randomBytes(16).toString("hex");
}

/** Read package.json version dynamically so --version never drifts. */
export function readPackageVersion(): string {
  try {
    const here = dirname(fileURLToPath(import.meta.url));
    const pkgPath = join(here, "..", "..", "package.json");
    if (existsSync(pkgPath)) {
      const parsed = JSON.parse(readFileSync(pkgPath, "utf8")) as {
        version?: unknown;
      };
      if (typeof parsed.version === "string" && parsed.version.trim()) {
        return parsed.version.trim();
      }
    }
  } catch {
    // Fallback below if package.json is unavailable.
  }
  return "0.3.0";
}

export function createSession(opts: {
  entry?: EntryKind;
  contextSources?: string[];
  seedText?: string;
  authToken?: string;
  workedExample?: WorkedExample;
}): Session {
  const now = new Date().toISOString();
  const seedPreview =
    typeof opts.seedText === "string" && opts.seedText.trim().length > 0
      ? opts.seedText.slice(0, 1200)
      : undefined;

  return {
    id: slug(),
    createdAt: now,
    updatedAt: now,
    entry: opts.entry ?? "blank",
    step: "paradox",
    paradoxAck: false,
    paradoxRevealed: false,
    arena: { industry: "", offering: "", audience: "" },
    workedExample: opts.workedExample
      ? { ...opts.workedExample, rivals: opts.workedExample.rivals.map((r) => ({ ...r })) }
      : { ...DEFAULT_WORKED_EXAMPLE, rivals: DEFAULT_WORKED_EXAMPLE.rivals.map((r) => ({ ...r })) },
    contextSources: [...(opts.contextSources ?? [])],
    ...(seedPreview !== undefined ? { seedPreview } : {}),
    answers: {},
    statement: "",
    truthmode: null,
    coachLog: [],
    coachBudget: { used: 0, max: 3, lastJob: null },
    status: "active",
    authToken: opts.authToken ?? randomToken(),
    version: 1,
    stepVersion: 1,
    previousStep: "paradox",
    statusVersion: 1,
    chillOfferedAt: null,
    satisfaction: emptySatisfaction(),
  };
}

function sleepSync(ms: number): void {
  const lock = new Int32Array(new SharedArrayBuffer(4));
  Atomics.wait(lock, 0, 0, ms);
}

function lockPid(contents: string): number | null {
  const pid = Number(contents.trim().split(":")[0]);
  return Number.isInteger(pid) && pid > 0 ? pid : null;
}

function lockHolderAlive(lockPath: string): boolean {
  try {
    const contents = readFileSync(lockPath, "utf8");
    const pid = lockPid(contents);
    if (pid === null) {
      return Date.now() - statSync(lockPath).mtimeMs < 1000;
    }
    try {
      process.kill(pid, 0);
      return true;
    } catch (err: unknown) {
      return (err as { code?: string }).code === "EPERM";
    }
  } catch {
    return false;
  }
}

function releaseStaleLock(lockPath: string): void {
  let observed = "";
  try {
    observed = readFileSync(lockPath, "utf8");
  } catch {
    return;
  }
  if (lockHolderAlive(lockPath)) return;
  const stalePath = `${lockPath}.stale.${process.pid}.${randomBytes(4).toString("hex")}`;
  try {
    renameSync(lockPath, stalePath);
  } catch {
    return;
  }
  try {
    const moved = readFileSync(stalePath, "utf8");
    if (moved === observed) {
      unlinkSync(stalePath);
      return;
    }
    try {
      renameSync(stalePath, lockPath);
    } catch {
      // Another waiter already created a lock at the original path.
    }
  } catch {
    // The renamed lock is already gone.
  }
}

export function withSessionLock<T>(
  rootDir: string,
  id: string,
  fn: () => T,
): T {
  const dir = sessionDir(rootDir, id);
  mkdirSync(dir, { recursive: true });
  const lockPath = join(dir, "session.lock");
  const token = `${process.pid}:${randomBytes(8).toString("hex")}`;
  const deadline = Date.now() + 5000;
  let fd: number | undefined;
  while (fd === undefined) {
    try {
      fd = openSync(lockPath, "wx");
      writeSync(fd, token);
    } catch (err: unknown) {
      if ((err as { code?: string }).code !== "EEXIST") throw err;
      if (!lockHolderAlive(lockPath)) {
        releaseStaleLock(lockPath);
        continue;
      }
      if (Date.now() >= deadline) {
        throw new Error(`timed out waiting for session lock: ${id}`);
      }
      sleepSync(15);
    }
  }
  try {
    return fn();
  } finally {
    try {
      closeSync(fd);
    } catch {
      // Ignore close errors during unlock.
    }
    try {
      if (readFileSync(lockPath, "utf8") === token) unlinkSync(lockPath);
    } catch {
      // Best-effort unlock.
    }
  }
}

type DiskMeta = {
  version: number;
  step: StepId;
  status: Session["status"];
  stepVersion?: number;
  previousStep?: StepId;
  statusVersion?: number;
};

function readDiskMeta(targetPath: string): DiskMeta | null {
  if (!existsSync(targetPath)) return null;
  const raw = JSON.parse(readFileSync(targetPath, "utf8")) as Partial<Session>;
  return {
    version: raw.version ?? 1,
    step: raw.step ?? "paradox",
    status: raw.status ?? "active",
    ...(typeof raw.stepVersion === "number" ? { stepVersion: raw.stepVersion } : {}),
    ...(raw.previousStep ? { previousStep: raw.previousStep } : {}),
    ...(typeof raw.statusVersion === "number"
      ? { statusVersion: raw.statusVersion }
      : {}),
  };
}

function stampSessionWrite(session: Session, disk: DiskMeta | null): void {
  const nextVersion = disk ? disk.version + 1 : (session.version ?? 1);
  if (disk && (session.version ?? 1) !== disk.version) {
    throw new SessionConflictError(session.id, session.version ?? 1, disk.version);
  }
  session.version = nextVersion;
  session.updatedAt = new Date().toISOString();
  session.coachLog = (session.coachLog ?? []).map((entry) => {
    if (entry.version === undefined) return { ...entry, version: nextVersion };
    if (entry.version === 0) {
      return { ...entry, version: disk?.version ?? nextVersion };
    }
    return entry;
  });
  if (!disk || disk.step !== session.step) {
    session.previousStep = disk?.step ?? session.step;
    session.stepVersion = nextVersion;
  } else if (disk.stepVersion !== undefined) {
    session.stepVersion = disk.stepVersion;
    if (disk.previousStep !== undefined) session.previousStep = disk.previousStep;
  } else {
    const revised = session.coachLog.some((entry) =>
      entry.text.startsWith("revised back to"),
    );
    const left = legacyStepLeft(session);
    if (left || session.step !== "paradox" || revised) {
      session.stepVersion = disk.version;
      if (left) session.previousStep = left;
      else delete session.previousStep;
    } else {
      delete session.stepVersion;
    }
  }
  if (!disk || disk.status !== session.status) {
    session.statusVersion = nextVersion;
  } else if (disk.statusVersion !== undefined) {
    session.statusVersion = disk.statusVersion;
  } else if (disk.status !== "active") {
    session.statusVersion = disk.version;
  } else {
    session.statusVersion = 0;
  }
}

function saveSessionAtomicUnlocked(rootDir: string, session: Session): void {
  const dir = sessionDir(rootDir, session.id);
  mkdirSync(dir, { recursive: true });
  const targetPath = join(dir, "session.json");
  stampSessionWrite(session, readDiskMeta(targetPath));
  const tempPath = join(
    dir,
    `session.json.tmp.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`,
  );
  writeFileSync(tempPath, JSON.stringify(session, null, 2), "utf8");
  renameSync(tempPath, targetPath);
}

export function saveSessionAtomic(rootDir: string, session: Session): void {
  withSessionLock(rootDir, session.id, () => {
    saveSessionAtomicUnlocked(rootDir, session);
  });
}

export function saveSession(rootDir: string, session: Session): void {
  saveSessionAtomic(rootDir, session);
}

export function updateSession(
  rootDir: string,
  id: string,
  mutator: (session: Session) => Session,
): Session {
  return withSessionLock(rootDir, id, () => {
    const current = loadSession(rootDir, id);
    const next = mutator(current);
    next.id = current.id;
    next.version = current.version;
    saveSessionAtomicUnlocked(rootDir, next);
    return next;
  });
}

function normalizeCoachLog(
  raw: unknown,
  sessionVersion: number,
  step: StepId,
): CoachEntry[] {
  if (!Array.isArray(raw)) return [];
  const entries = raw.map((entry) => entry as CoachEntry);
  const continued = entries.some(
    (entry) => entry.role === "human" && entry.step !== step,
  );
  const cap = continued
    ? Math.max(1, sessionVersion - 1)
    : Math.max(sessionVersion, 2);
  let seq = 1;
  return entries.map((item) => {
    if (typeof item.version === "number" && item.version > 0) {
      return { ...item, version: item.version };
    }
    seq += 1;
    return { ...item, version: Math.min(seq, cap) };
  });
}

export function loadSession(rootDir: string, id: string): Session {
  const path = join(sessionDir(rootDir, id), "session.json");
  if (!existsSync(path)) {
    throw new Error(`session not found: ${id}`);
  }
  const raw = JSON.parse(readFileSync(path, "utf8")) as Partial<Session>;
  return {
    id: raw.id ?? id,
    createdAt: raw.createdAt ?? new Date(0).toISOString(),
    updatedAt: raw.updatedAt ?? raw.createdAt ?? new Date(0).toISOString(),
    entry: raw.entry ?? "blank",
    step: raw.step ?? "paradox",
    paradoxAck: Boolean(raw.paradoxAck),
    paradoxRevealed: Boolean(raw.paradoxRevealed),
    arena: raw.arena ?? { industry: "", offering: "", audience: "" },
    workedExample: raw.workedExample ?? {
      ...DEFAULT_WORKED_EXAMPLE,
      rivals: DEFAULT_WORKED_EXAMPLE.rivals.map((r) => ({ ...r })),
    },
    contextSources: Array.isArray(raw.contextSources) ? raw.contextSources : [],
    ...(typeof raw.seedPreview === "string" ? { seedPreview: raw.seedPreview } : {}),
    answers: raw.answers ?? {},
    statement: raw.statement ?? "",
    truthmode: raw.truthmode ?? null,
    coachLog: normalizeCoachLog(
      raw.coachLog,
      raw.version ?? 1,
      raw.step ?? "paradox",
    ),
    coachBudget: raw.coachBudget ?? { used: 0, max: 3, lastJob: null },
    status: raw.status ?? "active",
    ...(raw.weakAdvance !== undefined ? { weakAdvance: raw.weakAdvance } : {}),
    authToken: raw.authToken ?? randomToken(),
    version: raw.version ?? 1,
    ...(typeof raw.stepVersion === "number" ? { stepVersion: raw.stepVersion } : {}),
    ...(raw.previousStep ? { previousStep: raw.previousStep } : {}),
    ...(typeof raw.statusVersion === "number"
      ? { statusVersion: raw.statusVersion }
      : {}),
    chillOfferedAt: raw.chillOfferedAt ?? null,
    ...(typeof raw.chillReason === "string" ? { chillReason: raw.chillReason } : {}),
    satisfaction: raw.satisfaction ?? emptySatisfaction(),
  };
}

export function listSessions(rootDir: string): Session[] {
  if (!existsSync(rootDir)) return [];
  return readdirSync(rootDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => {
      try {
        return loadSession(rootDir, d.name);
      } catch {
        return null;
      }
    })
    .filter((s): s is Session => s !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function writeSeed(rootDir: string, id: string, text: string): void {
  const dir = sessionDir(rootDir, id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "seed.md"), text, "utf8");
}

export function readSeed(rootDir: string, id: string): string | null {
  const path = join(sessionDir(rootDir, id), "seed.md");
  if (!existsSync(path)) return null;
  return readFileSync(path, "utf8");
}
