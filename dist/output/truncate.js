// Content truncation with size hints (AXI principle 3).
export function truncate(text, limit = 800) {
    if (text.length <= limit) {
        return { text, truncated: false, totalChars: text.length };
    }
    return { text: text.slice(0, limit), truncated: true, totalChars: text.length };
}
/** Renders the "... (truncated, N chars total)" marker line. */
export function truncationNote(t) {
    return `  ... (truncated, ${t.totalChars} chars total)`;
}
