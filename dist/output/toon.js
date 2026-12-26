// TOON (Token-Oriented Object Notation) emitter. All stdout flows through
// this module so every command stays consistent (AXI principle 1).
export function print(text) {
    process.stdout.write(text + "\n");
}
export function toonValue(value) {
    if (value === null || value === undefined)
        return "";
    const s = String(value).replace(/\r?\n/g, " ");
    if (/[,"]/.test(s))
        return '"' + s.replace(/"/g, '""') + '"';
    return s;
}
export function emitList(name, rows, fields, opts = {}) {
    const count = opts.total !== undefined && opts.total !== rows.length
        ? `${rows.length} of ${opts.total} total`
        : String(rows.length);
    const header = `${name}[${count}]{${fields.join(",")}}:`;
    const lines = rows.map((row) => "  " + fields.map((f) => toonValue(row[f])).join(","));
    return [header, ...lines].join("\n");
}
/** A named block of pre-formatted lines, e.g. help[2]: or next[3]:. */
export function emitBlock(name, lines) {
    return [
        `${name}[${lines.length}]:`,
        ...lines.map((l) => "  " + String(l).replace(/\r?\n/g, " ")),
    ].join("\n");
}
export function emitKV(pairs) {
    return pairs
        .map(([k, v]) => {
        const formatted = toonValue(v);
        return formatted === "" ? `${k}:` : `${k}: ${formatted}`;
    })
        .join("\n");
}
/**
 * Tolerant TOON parser used by the validator: checks that text is shaped
 * like TOON (top-level `key: value` / `name[N]{f,..}:` headers with indented
 * rows) without enforcing a strict grammar.
 */
export function parseToon(text) {
    const lines = text.split("\n");
    let allowIndent = false;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line.trim())
            continue;
        if (/^\s/.test(line)) {
            if (!allowIndent)
                return { ok: false, errorLine: i + 1 };
            continue;
        }
        const header = /^[A-Za-z][\w.-]*(\[[^\]]*\])?(\{[^}]*\})?:(\s.*|)$/.test(line);
        if (!header)
            return { ok: false, errorLine: i + 1 };
        allowIndent = true;
    }
    return { ok: true };
}
