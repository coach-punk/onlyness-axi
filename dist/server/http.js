import { createServer } from "node:http";
import { watch, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pauseSession } from "../commands/chill.js";
import { resumeSession } from "../commands/resume.js";
import { writeWorkshopFile } from "../commands/session-io.js";
import { advanceSession, applyHumanSubmit, canAdvance, defaultRivalSwap, emptyTruthmode, REVISABLE_STEPS, reviseStep, } from "../session/steps.js";
import { loadSession, sessionDir, updateSession } from "../session/store.js";
import { renderChill } from "../surface/chill.js";
import { renderPitch } from "../surface/pitch.js";
import { renderWorkshop } from "../surface/workshop.js";
import { runRubric } from "../truthmode/rubric.js";
function readBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        req.on("data", (c) => chunks.push(c));
        req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
        req.on("error", reject);
    });
}
function sendJson(res, status, body) {
    const data = JSON.stringify(body);
    res.writeHead(status, {
        "content-type": "application/json; charset=utf-8",
        "content-length": Buffer.byteLength(data),
    });
    res.end(data);
}
function sendText(res, status, body, contentType) {
    res.writeHead(status, {
        "content-type": contentType,
        "content-length": Buffer.byteLength(body),
    });
    res.end(body);
}
class RequestError extends Error {
    status;
    extra;
    constructor(status, message, extra) {
        super(message);
        this.status = status;
        this.extra = extra;
    }
}
function requireActive(session, resumeHint) {
    if (session.status === "active")
        return;
    throw new RequestError(409, resumeHint
        ? `session ${session.status} — resume or start a new session`
        : `session ${session.status}`);
}
function parseJsonBody(raw) {
    if (!raw.trim())
        return {};
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("body must be a JSON object");
    }
    return parsed;
}
function ensureTruthmodeRubric(session) {
    if (session.step !== "truthmode" || session.statement.trim().length === 0) {
        return { session, updated: false };
    }
    const prior = session.truthmode ?? emptyTruthmode();
    const needsRubric = prior.verdict === null;
    const needsSwap = !prior.swap.trim();
    if (!needsRubric && !needsSwap) {
        return { session, updated: false };
    }
    const rubric = needsRubric
        ? runRubric(session.statement, session.arena)
        : { verdict: prior.verdict, checks: prior.checks };
    return {
        session: {
            ...session,
            truthmode: {
                ...prior,
                verdict: rubric.verdict,
                checks: rubric.checks,
                swap: needsSwap ? defaultRivalSwap(session) : prior.swap,
            },
        },
        updated: true,
    };
}
export async function startServer(opts) {
    const { rootDir, sessionId } = opts;
    const listenPort = opts.port ?? 0;
    const dir = sessionDir(rootDir, sessionId);
    const initialSession = loadSession(rootDir, sessionId);
    const token = opts.token ?? initialSession.authToken;
    const activeStreams = new Set();
    let lastActivityAt = Date.now();
    let closed = false;
    const server = createServer(async (req, res) => {
        lastActivityAt = Date.now();
        try {
            const url = new URL(req.url ?? "/", "http://127.0.0.1");
            const method = req.method ?? "GET";
            const pathname = url.pathname;
            if (method === "GET" && pathname === "/favicon.ico") {
                res.writeHead(204);
                res.end();
                return;
            }
            let reqToken = null;
            let effectivePath = pathname;
            if (pathname.startsWith("/s/")) {
                const parts = pathname.slice(3).split("/");
                reqToken = parts[0] || null;
                effectivePath = "/" + parts.slice(1).join("/");
                if (effectivePath === "/index.html")
                    effectivePath = "/";
            }
            else if (pathname.startsWith("/api/")) {
                const parts = pathname.slice(5).split("/");
                if (parts.length >= 2 && parts[0] === token) {
                    reqToken = parts[0];
                    effectivePath = "/api/" + parts.slice(1).join("/");
                }
                else {
                    effectivePath = pathname;
                }
            }
            if (!reqToken) {
                const authHeader = req.headers["authorization"];
                if (authHeader && authHeader.startsWith("Bearer ")) {
                    reqToken = authHeader.slice(7).trim();
                }
                else if (typeof req.headers["x-onlyness-token"] === "string") {
                    reqToken = req.headers["x-onlyness-token"].trim();
                }
                else if (url.searchParams.has("token")) {
                    reqToken = url.searchParams.get("token");
                }
            }
            // Origin check for state-changing POST requests
            if (method === "POST") {
                const originHeader = req.headers["origin"];
                if (typeof originHeader === "string" && originHeader.trim() !== "") {
                    try {
                        const originUrl = new URL(originHeader);
                        const host = originUrl.hostname;
                        if (host !== "127.0.0.1" && host !== "localhost") {
                            sendJson(res, 403, { error: "forbidden origin" });
                            return;
                        }
                    }
                    catch {
                        sendJson(res, 403, { error: "invalid origin header" });
                        return;
                    }
                }
            }
            // Workshop / chill HTML route (/s/:token/)
            if (method === "GET" &&
                (pathname === "/" || (pathname.startsWith("/s/") && effectivePath === "/"))) {
                if (reqToken !== token) {
                    sendText(res, 403, pathname.startsWith("/s/")
                        ? "invalid session token"
                        : "token required: access via /s/<token>/", "text/plain; charset=utf-8");
                    return;
                }
                const session = loadSession(rootDir, sessionId);
                const html = session.status === "paused"
                    ? renderChill(session, session.chillReason, { live: true, token })
                    : renderWorkshop(session, { live: true, token });
                sendText(res, 200, html, "text/html; charset=utf-8");
                return;
            }
            // Pitch HTML route (/s/:token/pitch or /pitch with token)
            if (method === "GET" &&
                (effectivePath === "/pitch" || pathname === "/pitch")) {
                if (reqToken !== token) {
                    sendText(res, 403, "forbidden", "text/plain; charset=utf-8");
                    return;
                }
                const pitchPath = join(dir, "pitch.html");
                const session = loadSession(rootDir, sessionId);
                if (canAdvance({ ...session, step: "pitch" }).ok ||
                    session.step === "done") {
                    const generated = renderPitch(session);
                    writeFileSync(pitchPath, generated, "utf8");
                    sendText(res, 200, generated, "text/html; charset=utf-8");
                    return;
                }
                sendText(res, 404, "pitch.html not found", "text/plain; charset=utf-8");
                return;
            }
            // API authorization
            if (effectivePath.startsWith("/api/")) {
                if (token && reqToken !== token) {
                    sendJson(res, 401, {
                        error: "unauthorized: valid session token required",
                    });
                    return;
                }
            }
            // GET /api/:token/session
            if (method === "GET" && effectivePath === "/api/session") {
                const session = loadSession(rootDir, sessionId);
                sendJson(res, 200, session);
                return;
            }
            // GET /api/:token/stream (SSE live sync)
            if (method === "GET" && effectivePath === "/api/stream") {
                res.writeHead(200, {
                    "content-type": "text/event-stream; charset=utf-8",
                    "cache-control": "no-cache",
                    connection: "keep-alive",
                });
                let lastKey = "";
                let streamClosed = false;
                const pushIfChanged = () => {
                    if (streamClosed)
                        return;
                    try {
                        const latest = loadSession(rootDir, sessionId);
                        const key = `${latest.version}:${latest.updatedAt}`;
                        if (key !== lastKey) {
                            lastKey = key;
                            res.write(`event: session\ndata: ${JSON.stringify(latest)}\n\n`);
                        }
                    }
                    catch {
                        // Ignore transient atomic rename races
                    }
                };
                pushIfChanged();
                let watcher = null;
                try {
                    watcher = watch(dir, () => pushIfChanged());
                }
                catch {
                    watcher = null;
                }
                const pollTimer = setInterval(pushIfChanged, 400);
                const cleanup = () => {
                    if (streamClosed)
                        return;
                    streamClosed = true;
                    lastActivityAt = Date.now();
                    clearInterval(pollTimer);
                    if (watcher) {
                        try {
                            watcher.close();
                        }
                        catch {
                            // Ignore
                        }
                    }
                    activeStreams.delete(cleanup);
                    try {
                        res.end();
                    }
                    catch {
                        // Ignore
                    }
                };
                activeStreams.add(cleanup);
                req.on("close", cleanup);
                return;
            }
            // POST /api/:token/submit
            if (method === "POST" && effectivePath === "/api/submit") {
                const body = parseJsonBody(await readBody(req));
                const session = updateSession(rootDir, sessionId, (current) => {
                    requireActive(current, true);
                    return ensureTruthmodeRubric(applyHumanSubmit(current, body)).session;
                });
                writeWorkshopFile(session, rootDir);
                sendJson(res, 200, {
                    ok: true,
                    version: session.version,
                    step: session.step,
                    status: session.status,
                });
                return;
            }
            // POST /api/:token/truthmode-check
            if (method === "POST" && effectivePath === "/api/truthmode-check") {
                let verdict;
                let checks = [];
                const session = updateSession(rootDir, sessionId, (current) => {
                    requireActive(current, false);
                    if (!current.statement.trim()) {
                        throw new RequestError(409, "draft an onlyness statement first");
                    }
                    const rubric = runRubric(current.statement, current.arena);
                    verdict = rubric.verdict;
                    checks = rubric.checks;
                    return {
                        ...current,
                        truthmode: {
                            ...(current.truthmode ?? emptyTruthmode()),
                            verdict: rubric.verdict,
                            checks: rubric.checks,
                        },
                    };
                });
                writeWorkshopFile(session, rootDir);
                sendJson(res, 200, {
                    ok: true,
                    version: session.version,
                    step: session.step,
                    status: session.status,
                    verdict,
                    checks,
                });
                return;
            }
            // POST /api/:token/advance
            if (method === "POST" && effectivePath === "/api/advance") {
                let session = loadSession(rootDir, sessionId);
                requireActive(session, true);
                const checked = ensureTruthmodeRubric(session);
                if (checked.updated) {
                    session = updateSession(rootDir, sessionId, (current) => {
                        requireActive(current, true);
                        return ensureTruthmodeRubric(current).session;
                    });
                    writeWorkshopFile(session, rootDir);
                }
                const gate = canAdvance(session);
                if (!gate.ok) {
                    sendJson(res, 409, { error: gate.reason ?? "cannot advance" });
                    return;
                }
                const fromStep = session.step;
                session = updateSession(rootDir, sessionId, (current) => {
                    requireActive(current, true);
                    const nextGate = canAdvance(current);
                    if (!nextGate.ok) {
                        throw new RequestError(409, nextGate.reason ?? "cannot advance");
                    }
                    return advanceSession(current);
                });
                writeWorkshopFile(session, rootDir);
                if (fromStep === "pitch" && session.step === "done") {
                    try {
                        writeFileSync(join(dir, "pitch.html"), renderPitch(session), "utf8");
                    }
                    catch {
                        // Best-effort pitch file refresh.
                    }
                }
                sendJson(res, 200, {
                    ok: true,
                    version: session.version,
                    step: session.step,
                    status: session.status,
                });
                return;
            }
            // POST /api/:token/revise
            if (method === "POST" && effectivePath === "/api/revise") {
                const body = parseJsonBody(await readBody(req));
                const target = typeof body["step"] === "string" ? body["step"] : "";
                if (!REVISABLE_STEPS.includes(target)) {
                    sendJson(res, 400, {
                        error: `invalid revise step '${target}'`,
                        valid: REVISABLE_STEPS,
                    });
                    return;
                }
                const session = updateSession(rootDir, sessionId, (current) => {
                    requireActive(current, false);
                    return reviseStep(current, target);
                });
                writeWorkshopFile(session, rootDir);
                sendJson(res, 200, {
                    ok: true,
                    version: session.version,
                    step: session.step,
                    status: session.status,
                });
                return;
            }
            // POST /api/:token/need-coach
            if (method === "POST" && effectivePath === "/api/need-coach") {
                const raw = await readBody(req);
                const body = raw.trim() ? parseJsonBody(raw) : {};
                const reason = typeof body["reason"] === "string" && body["reason"].trim()
                    ? body["reason"].trim()
                    : "stuck";
                const session = updateSession(rootDir, sessionId, (current) => {
                    requireActive(current, false);
                    return applyHumanSubmit(current, {
                        humanMessage: `need-coach: ${reason}`,
                    });
                });
                writeWorkshopFile(session, rootDir);
                sendJson(res, 200, {
                    ok: true,
                    version: session.version,
                    step: session.step,
                    status: session.status,
                });
                return;
            }
            // POST /api/:token/weak-advance
            if (method === "POST" && effectivePath === "/api/weak-advance") {
                const session = updateSession(rootDir, sessionId, (current) => {
                    requireActive(current, false);
                    return applyHumanSubmit(current, { weakAdvance: true });
                });
                writeWorkshopFile(session, rootDir);
                sendJson(res, 200, {
                    ok: true,
                    version: session.version,
                    step: session.step,
                    status: session.status,
                });
                return;
            }
            // POST /api/:token/chill
            if (method === "POST" &&
                (effectivePath === "/api/chill" || effectivePath === "/api/chill/accept")) {
                const raw = await readBody(req);
                const body = raw.trim() ? parseJsonBody(raw) : {};
                const reason = typeof body["reason"] === "string" ? body["reason"] : undefined;
                const session = pauseSession(rootDir, sessionId, reason);
                sendJson(res, 200, {
                    ok: true,
                    version: session.version,
                    step: session.step,
                    status: session.status,
                });
                return;
            }
            // POST /api/:token/resume
            if (method === "POST" &&
                (effectivePath === "/api/resume" ||
                    effectivePath === "/api/chill/resume")) {
                const session = resumeSession(rootDir, sessionId);
                sendJson(res, 200, {
                    ok: true,
                    version: session.version,
                    step: session.step,
                    status: session.status,
                });
                return;
            }
            sendJson(res, 404, { error: "not found" });
        }
        catch (err) {
            if (err instanceof RequestError) {
                sendJson(res, err.status, {
                    error: err.message,
                    ...(err.extra ?? {}),
                });
                return;
            }
            const message = err instanceof Error ? err.message : String(err);
            sendJson(res, 500, { error: message });
        }
    });
    await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(listenPort, "127.0.0.1", () => resolve());
    });
    const addr = server.address();
    if (addr === null || typeof addr === "string") {
        throw new Error("failed to bind server");
    }
    let idleTimer = null;
    const close = async () => {
        if (closed)
            return;
        closed = true;
        if (idleTimer) {
            clearInterval(idleTimer);
            idleTimer = null;
        }
        for (const cleanup of [...activeStreams]) {
            cleanup();
        }
        await new Promise((resolve, reject) => {
            server.close((err) => (err ? reject(err) : resolve()));
        });
    };
    if (opts.idleTimeoutMs && opts.idleTimeoutMs > 0) {
        const checkEvery = Math.max(50, Math.min(opts.idleTimeoutMs, 60_000));
        idleTimer = setInterval(() => {
            if (!closed &&
                activeStreams.size === 0 &&
                Date.now() - lastActivityAt >= opts.idleTimeoutMs) {
                close().then(() => opts.onIdleClose?.(), () => opts.onIdleClose?.());
            }
        }, checkEvery);
        idleTimer.unref();
    }
    return {
        port: addr.port,
        token,
        close,
    };
}
