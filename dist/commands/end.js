import { emitBlock, emitKV, print } from "../output/toon.js";
import { stopViewServer } from "../server/runtime.js";
import { updateSession } from "../session/store.js";
import { requireSession, root, writeWorkshopFile } from "./session-io.js";
export const endCommand = {
    spec: {
        name: "end",
        summary: "Stop local HTTP server and mark session ended cleanly",
        args: [
            { name: "session", required: true, description: "session id" },
        ],
        flags: [],
        examples: ["onlyness-axi end only-7k2m"],
    },
    run(parsed) {
        const id = parsed.positionals[0];
        let session = requireSession(id);
        const rootDir = root();
        stopViewServer(rootDir, session.id);
        session = updateSession(rootDir, session.id, (current) => ({
            ...current,
            status: "ended",
        }));
        writeWorkshopFile(session, rootDir);
        print(emitKV([
            ["session", session.id],
            ["status", session.status],
            ["step", session.step],
        ]));
        print(emitBlock("next", [
            `1. onlyness-axi result ${session.id}`,
            "2. onlyness-axi start --entry blank",
        ]));
        return 0;
    },
};
