import { AxiError, UsageError } from "../output/errors.js";
import { emitBlock, emitKV, print } from "../output/toon.js";
import { consumeCoachTurn } from "../session/coach.js";
import { updateSession } from "../session/store.js";
import { requireSession, root, workshopFilePath, writeWorkshopFile, } from "./session-io.js";
function appendSystem(session, text) {
    return {
        ...session,
        coachLog: [
            ...session.coachLog,
            {
                at: new Date().toISOString(),
                step: session.step,
                role: "system",
                text,
            },
        ],
    };
}
export const coachCommand = {
    spec: {
        name: "coach",
        summary: "Post a coach or system message onto the workshop surface (alias: reply)",
        args: [
            { name: "session", required: true, description: "session id" },
        ],
        flags: [
            {
                name: "text",
                type: "string",
                description: "message text (required)",
            },
            {
                name: "system",
                type: "boolean",
                default: false,
                description: "system message; does not burn coach budget",
            },
            {
                name: "offer-chill",
                type: "boolean",
                default: false,
                description: "offer a one-shot Accept break control (does not pause until accepted)",
            },
        ],
        examples: [
            'onlyness-axi coach s-… --text "Who specifically hurts?"',
            'onlyness-axi coach s-… --system --text "Arena draft from mutual context"',
            'onlyness-axi coach s-… --system --offer-chill --text "Take a break — come back when your head is clearer."',
        ],
    },
    run(parsed) {
        const id = parsed.positionals[0];
        const text = parsed.flags["text"];
        if (typeof text !== "string" || !text.trim()) {
            throw new UsageError("flag --text is required", 'usage: onlyness-axi coach <session> --text "…"');
        }
        const asSystem = Boolean(parsed.flags["system"]);
        const offerChill = Boolean(parsed.flags["offer-chill"]);
        let session = requireSession(id);
        const rootDir = root();
        if (session.status === "paused") {
            throw new AxiError("session is paused", `onlyness-axi resume ${id} before coaching`);
        }
        if (session.status === "ended") {
            throw new AxiError("session already ended", "start a new session with onlyness-axi start");
        }
        session = updateSession(rootDir, id, (current) => {
            if (current.status === "paused") {
                throw new AxiError("session is paused", `onlyness-axi resume ${id} before coaching`);
            }
            if (current.status === "ended") {
                throw new AxiError("session already ended", "start a new session with onlyness-axi start");
            }
            // Chill offers never burn clarify/ground/mirror budget.
            let next = current;
            if (asSystem || offerChill) {
                next = appendSystem(current, text);
            }
            else {
                const result = consumeCoachTurn(current, text);
                if (result.exhausted) {
                    throw new AxiError("coach budget exhausted for this step", "offer exits (examples / stuck / weak advance), chill, revise, or advance when gate ready");
                }
                next = result.session;
            }
            if (offerChill) {
                next = {
                    ...next,
                    chillOfferedAt: new Date().toISOString(),
                };
            }
            return next;
        });
        writeWorkshopFile(session, rootDir);
        print(emitKV([
            ["session", session.id],
            ["step", session.step],
            ["role", asSystem || offerChill ? "system" : "coach"],
            ["coachBudgetUsed", `${session.coachBudget.used}/${session.coachBudget.max}`],
            ["lastJob", session.coachBudget.lastJob ?? ""],
            ["chillOffered", offerChill ? "true" : "false"],
            ["workshopFile", workshopFilePath(session.id)],
        ]));
        print(emitBlock("next", [
            offerChill
                ? `1. Wait for Accept break (or onlyness-axi chill ${id})`
                : `1. onlyness-axi status ${session.id}`,
            `2. onlyness-axi advance ${session.id} when gate ready`,
        ]));
        return 0;
    },
};
export const replyCommand = coachCommand;
