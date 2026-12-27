import { describe, expect, it } from "vitest";
import { createSession } from "../src/session/store.js";
import { NARRATOR_SCRIPTS, NARRATOR_TREES } from "../src/surface/narrator.js";
import { renderWorkshop } from "../src/surface/workshop.js";

describe("narration trees and human welcome", () => {
  it("gives every cue a branching tree with why, example, or watch-for beats", () => {
    for (const key of Object.keys(NARRATOR_SCRIPTS) as Array<keyof typeof NARRATOR_SCRIPTS>) {
      const tree = NARRATOR_TREES[key];
      expect(tree.length).toBeGreaterThanOrEqual(2);
      expect(tree[0]).toBe(NARRATOR_SCRIPTS[key]);
      expect(tree.join(" ")).not.toMatch(/[—–]/);
    }
    expect(NARRATOR_TREES.paradox_intro.join(" ")).toMatch(/why|matters/i);
    expect(NARRATOR_TREES.arena_intro.join(" ")).toMatch(/example/i);
    expect(NARRATOR_TREES.axis_intro.join(" ")).toMatch(/watch/i);
    expect(NARRATOR_TREES.off_axis_lifted[0]).toBe(NARRATOR_SCRIPTS.off_axis_lifted);
    expect(NARRATOR_TREES.truthmode_fail[0]).toBe(NARRATOR_SCRIPTS.truthmode_fail);
  });

  it("keeps the British narrator slower and tap-paced in the workshop client", () => {
    const html = renderWorkshop(createSession({ entry: "blank" }), { live: true, token: "tok_narr" });
    expect(html).toContain("utt.pitch = 0.86");
    expect(html).toContain("SPEECH_RATE = 0.78");
    expect(html).toContain("Tap to continue");
    expect(html).toContain("Read this beat");
    expect(html).toContain("playTree");
    expect(html).toContain("speechGen");
    expect(html).toContain("markSpeechDone");
    expect(html).toContain("synth.speaking || synth.pending");
    expect(html).not.toContain("utt.rate = 0.93");
  });

  it("maps letterboxed svg pointers through the drawn viewBox", () => {
    const html = renderWorkshop(createSession({ entry: "blank" }), { live: true, token: "tok_svg" });
    expect(html).toContain("var drawnW = (vb.width || 1) * scale;");
    expect(html).toContain("(evt.clientX - rect.left - offsetX) / (scale || 1)");
  });

  it("shows the coach drawer after a coach note exists", () => {
    const session = createSession({ entry: "blank" });
    session.coachLog = [
      {
        at: new Date().toISOString(),
        step: "paradox",
        role: "coach",
        text: "Who is the exact buyer?",
        job: "clarify",
      },
    ];
    const html = renderWorkshop(session, { live: true, token: "tok_coach" });
    expect(html).toContain('id="coach-rail" class="coach-rail"');
    expect(html).not.toContain('id="coach-rail" class="coach-rail hidden"');
    expect(html).toContain("3 coaching turns per step");
  });
});
