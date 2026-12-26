import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync, } from "node:fs";
import { dirname, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { sessionDir } from "../session/store.js";
const START_TIMEOUT_MS = 5_000;
const START_POLL_MS = 50;
export function serverInfoPath(rootDir, sessionId) {
    return join(sessionDir(rootDir, sessionId), "server.json");
}
export function readServerInfo(rootDir, sessionId) {
    const path = serverInfoPath(rootDir, sessionId);
    if (!existsSync(path))
        return null;
    try {
        const raw = JSON.parse(readFileSync(path, "utf8"));
        if (raw === null ||
            typeof raw !== "object" ||
            Array.isArray(raw) ||
            typeof raw.pid !== "number" ||
            typeof raw.port !== "number" ||
            typeof raw.token !== "string") {
            return null;
        }
        return raw;
    }
    catch {
        return null;
    }
}
export function writeServerInfo(rootDir, sessionId, info) {
    const dir = sessionDir(rootDir, sessionId);
    mkdirSync(dir, { recursive: true });
    const targetPath = serverInfoPath(rootDir, sessionId);
    const tempPath = join(dir, `server.json.tmp.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`);
    writeFileSync(tempPath, JSON.stringify(info, null, 2), "utf8");
    renameSync(tempPath, targetPath);
}
export function clearServerInfo(rootDir, sessionId) {
    const path = serverInfoPath(rootDir, sessionId);
    if (!existsSync(path))
        return;
    try {
        unlinkSync(path);
    }
    catch {
        // Best-effort cleanup.
    }
}
export function isPidAlive(pid) {
    if (!Number.isInteger(pid) || pid <= 0)
        return false;
    try {
        process.kill(pid, 0);
        return true;
    }
    catch (err) {
        const code = err?.code;
        return code === "EPERM";
    }
}
export function serverUrl(info) {
    return `http://127.0.0.1:${info.port}/s/${info.token}/`;
}
export function serverPitchUrl(info) {
    return `http://127.0.0.1:${info.port}/s/${info.token}/pitch`;
}
export async function isServerHealthy(info) {
    if (!isPidAlive(info.pid))
        return false;
    try {
        const res = await fetch(`http://127.0.0.1:${info.port}/api/${encodeURIComponent(info.token)}/session`, { signal: AbortSignal.timeout(1500) });
        return res.ok;
    }
    catch {
        return false;
    }
}
function resolveCliEntry() {
    const here = dirname(fileURLToPath(import.meta.url));
    const binCandidate = join(here, "..", "..", "bin", "onlyness-axi.js");
    if (existsSync(binCandidate))
        return binCandidate;
    const fromArgv = process.argv[1];
    if (fromArgv && fromArgv.length > 0)
        return fromArgv;
    throw new Error("cannot locate onlyness-axi CLI entry point");
}
function tryKill(pid) {
    if (typeof pid !== "number" || pid <= 0)
        return;
    try {
        process.kill(pid, "SIGTERM");
    }
    catch {
        // Process may already have exited.
    }
}
export async function ensureViewServer(rootDir, sessionId, opts) {
    const existing = readServerInfo(rootDir, sessionId);
    if (existing && (await isServerHealthy(existing))) {
        return existing;
    }
    if (existing) {
        clearServerInfo(rootDir, sessionId);
    }
    const entryBin = resolveCliEntry();
    const args = [entryBin, "view", sessionId, "--daemon"];
    if (typeof opts?.port === "number" && opts.port > 0) {
        args.push("--port", String(opts.port));
    }
    const child = spawn(process.execPath, args, {
        detached: true,
        stdio: "ignore",
        cwd: process.cwd(),
        env: process.env,
    });
    child.unref();
    const deadline = Date.now() + START_TIMEOUT_MS;
    while (Date.now() < deadline) {
        const info = readServerInfo(rootDir, sessionId);
        if (info && (await isServerHealthy(info))) {
            return info;
        }
        if (child.exitCode !== null) {
            break;
        }
        await delay(START_POLL_MS);
    }
    const stale = readServerInfo(rootDir, sessionId);
    tryKill(stale?.pid ?? child.pid);
    clearServerInfo(rootDir, sessionId);
    throw new Error(`local workshop server failed to start for ${sessionId}`);
}
export function stopViewServer(rootDir, sessionId) {
    const info = readServerInfo(rootDir, sessionId);
    if (info) {
        tryKill(info.pid);
        clearServerInfo(rootDir, sessionId);
    }
}
