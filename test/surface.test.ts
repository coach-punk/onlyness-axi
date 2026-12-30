import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createSession } from "../src/session/store.js";
import { renderChill } from "../src/surface/chill.js";
import { renderPitch } from "../src/surface/pitch.js";
import { renderWorkshop } from "../src/surface/workshop.js";

function richSession() {
  const s = createSession({ entry: "prune", seedText: "Legacy onboarding deck notes." });
  s.step = "off_axis";
  s.paradoxAck = true;
  s.arena = {
    industry: "Used cars",
    offering: "Car vending tower",
    audience: "First-time buyers",
  };
  s.answers = {
    stand: {
      who: "First-time buyers",
      job: "Buy a car without dealer pressure",
      solved: "Pick online and retrieve from a glass tower",
    },
    axis: {
      leftPole: "Sketchy curb lot",
      rightPole: "Discount warehouse",
      scale: "Sketchy curb lot to Discount warehouse",
      selfX: 70,
      place: "Position 70/100",
      rivals: [
        { id: "r1", label: "Metro Auto", x: 42 },
        { id: "r2", label: "Honest Bob", x: 75 },
      ],
      ifWin: "Margin compression on the same lot",
    },
    off_axis: {
      axisLabel: "Vending theater pickup",
      territory: "Glass vending tower experience",
      selfX: 65,
      selfY: 85,
    },
  };
  s.statement = "I am the only car retailer that sells cars from a vending machine";
  s.truthmode = {
    verdict: "pass",
    checks: [],
    swap: "Honest Bob claims a vending machine despite running a gravel lot.",
    itch: "Eliminates negotiation dread",
    sticky: "Glass car vending tower",
    jackBlack: "Traditional dealerships sound absurd making that claim",
    cuts: ["Haggling desks", "Paper finance folders"],
  };
  return s;
}

describe("narrated spatial surface templates", () => {
  it("renders Brand Book workshop stage with interactive 1D/2D SVGs, narrator, and revise controls", () => {
    const html = renderWorkshop(richSession(), { live: false, token: "" });
    expect(html).toContain("--color-paper");
    expect(html).toContain("Google Sans Flex");
    expect(html).toContain("Google Sans Code");
    expect(html).toContain('"ROND" 0');
    expect(html).not.toContain("Host Grotesk");
    expect(html).not.toContain("JetBrains Mono");
    expect(html).not.toContain("Boska");
    expect(html).not.toContain("Geist");
    expect(html).not.toContain("fonts.googleapis.com");
    expect(html).not.toContain("api.fontshare.com");
    expect(html).toContain("svg-axis-1d");
    expect(html).toContain("svg-off-axis-2d");
    expect(html).toContain("paradox-svg");
    expect(html).toContain("narrator-voice-select");
    expect(html).toContain("aria-live=\"polite\"");
    expect(html).toContain("en-GB");
    expect(html).toContain("btn-brad-toggle");
    expect(html).toContain("btn-brad-speak");
    expect(html).toContain("btn-add-cut");
    expect(html).toContain("btn-revise-off-axis");
    expect(html).toContain("btn-copy-submit");
    expect(html).toContain('id="tm-swap"');
    expect(html).toContain('id="btn-gen-swap"');
    expect(html).toContain('id="btn-speak-swap"');
    expect(html).toContain('id="btn-run-truthmode-check"');
    expect(html).toContain('id="step-feedback"');
    expect(html).toContain('<link rel="icon"');
    expect(html).not.toMatch(/\/api\/submit/);
    expect(html).not.toMatch(/\/api\/session/);

    // Strip script/style to assert zero em/en dashes in visible HTML prose
    const visible = html
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<script[\s\S]*?<\/script>/gi, "");
    expect(visible).not.toMatch(/[—–]/);
  });

  it("renders intro guide modal dialog, persistent guide banner, active-step outline, and toast region", () => {
    const html = renderWorkshop(richSession(), { live: true, token: "tok_guide_1" });
    expect(html).toContain('<dialog id="intro-dialog"');
    expect(html).toContain('closedby="any"');
    expect(html).toContain('aria-labelledby="intro-dialog-title"');
    expect(html).not.toMatch(/<dialog[^>]*role="dialog"/);
    expect(html).not.toMatch(/<dialog[^>]*aria-modal/);
    expect(html).toContain('id="btn-open-guide"');
    expect(html).toContain('command="show-modal"');
    expect(html).toContain('commandfor="intro-dialog"');
    expect(html).toContain('id="btn-toggle-tips"');
    expect(html).toContain('id="step-guide-banner"');
    expect(html).toContain('id="step-guide-text"');
    expect(html).toContain('<div id="toast-region" class="toast-region" role="region" aria-label="Notifications"></div>');
    expect(html).toContain('id="toast-live-polite"');
    expect(html).toContain('id="toast-live-assertive"');
    expect(html).toContain('setAttribute("popover", "manual")');
    expect(html).toContain(":is(:popover-open, .\\:popover-open)");
    expect(html).toContain("transition-behavior: allow-discrete");
    expect(html).toContain("@starting-style");
    expect(html).toContain("overscroll-behavior: contain");
    expect(html).toContain('[data-cue="active"]');
    expect(html).toContain("outline: 2px solid var(--color-focus)");
    expect(html).not.toContain("ember-beacon");
    expect(html).not.toContain("backdrop-filter");
    expect(html).toContain("color-scheme: light");
    expect(html).toContain("#F7F8FA");
    expect(html).toContain("#0E7C66");
    expect(html).toContain(".narrator-select");
    expect(html).toContain("display: none");
    expect(html).toContain("--narrator-offset");
    expect(html).toContain("window.scrollTo(0, 0)");
    expect(html).toContain("1. Workshop stage");
    expect(html).not.toContain("Workshop stage (left)");
    expect(html).toContain(".intro-dialog__body");
    expect(html).toContain("overflow: hidden");
    expect(html).toContain("scrollbar-width: none");
    expect(html).toContain("scrollCurrentStepChip");
    expect(html).toContain("flex-wrap: nowrap");
    expect(html).toContain(".intro-dialog__actions {\n    flex-direction: column;");
    expect(html).toContain(".intro-dialog .stage-lead");
    expect(html).toContain("line-height: 1.45");
    expect(html).toContain("grid-template-areas:\n      \"tag . focus\"\n      \"text text text\";");
    expect(html).toContain(".guide-banner #btn-guide-focus");
    expect(html).toContain("@media (max-width: 400px)");
    expect(html).toContain(".brand-lockup h1 {\n    width: 100%;");
    expect(html).toContain(".paradox-lab {\n    margin-top: var(--space-xs);");
    expect(html).toContain("Start with narrator voice");
    expect(html).toContain("coach panel appears only after a note exists");
    expect(html).toContain('id="coach-rail" class="coach-rail hidden"');
    expect(html).toContain("if (offSelfY < 15)");
    expect(html).toContain("#svg-axis-1d .svg-label");
    expect(html).toContain("font-size: 22px");
    expect(html).toContain("Worked specimen map for");
    expect(html).toContain("viewBox=\"0 0 460 248\"");
    expect(html).toContain("specimen-rivals");
    expect(html).toContain("On the axis:");
  });

  it("uses authenticated token paths and EventSource in live mode", () => {
    const html = renderWorkshop(richSession(), { live: true, token: "tok_secret_123" });
    expect(html).toContain("tok_secret_123");
    expect(html).toContain("EventSource");
    expect(html).toContain("/stream");
    expect(html).toContain(">Continue</button>");
    expect(html).toContain('id="btn-submit-paradox"');
    expect(html).toMatch(/id="btn-submit-paradox"[^>]*hidden|hidden[^>]*id="btn-submit-paradox"/);
    expect(html).not.toContain("Live SSE sync");
    expect(html).not.toMatch(/fetch\(["']\/api\/submit/);
  });

  it("renders pitch deliverable with real rivals, swap, cuts, and zero canned boilerplate", () => {
    const html = renderPitch(richSession());
    expect(html).toContain('data-role="statement-open"');
    expect(html).toContain('data-role="statement-close"');
    expect(html).toContain("Metro Auto");
    expect(html).toContain("Honest Bob");
    expect(html).toContain("Haggling desks");
    expect(html).toContain("Honest Bob claims a vending machine");
    expect(html).toContain("Rival swap test");
    expect(html).toContain("Rival resistance");
    expect(html).toContain("Off-axis territory:");
    expect(html).toContain("Vending theater pickup");
    expect(html).not.toContain("Jack Black bar");
    const long = richSession();
    long.answers.off_axis = {
      ...(long.answers.off_axis as object),
      axisLabel: "Self-service vending theater instead of dealership negotiation",
    };
    const longHtml = renderPitch(long);
    expect(longHtml).toContain("dealership negotiation");
    expect(longHtml).not.toContain("instead of deal</text>");
    expect(longHtml).toContain("<tspan");
    expect(html).toContain(".map-panel");
    expect(html).toContain("margin: 0");
    expect(html).toContain("font-size: 18px");
    expect(html).toContain("btn-narrate-pitch");
    expect(html).toContain('<link rel="icon"');
    expect(html).not.toContain("Keep restating");
    expect(html).not.toContain("fizzy-water race");
  });

  it("renders chill pause room cleanly for standalone and live modes", () => {
    const s = richSession();
    const standalone = renderChill(s, "Step away for tea.", { live: false, token: "" });
    expect(standalone).toContain("You are permitted to stop.");
    expect(standalone).toContain('<link rel="icon"');
    expect(standalone).toContain("btn-copy-resume");
    expect(standalone).not.toContain('id="btn-resume-live"');

    const live = renderChill(s, "Step away for tea.", { live: true, token: "tok_abc" });
    expect(live).toContain('id="btn-resume-live"');
    expect(live).toContain("tok_abc");
  });

  it("emits syntactically valid embedded JS scripts without eaten escapes", () => {
    const s = richSession();
    const pages = [
      { name: "workshop-standalone", html: renderWorkshop(s, { live: false, token: "" }) },
      { name: "workshop-live", html: renderWorkshop(s, { live: true, token: "tok_secret_123" }) },
      { name: "pitch", html: renderPitch(s) },
      { name: "chill-live", html: renderChill(s, "Rest", { live: true, token: "tok_abc" }) },
    ];

    for (const page of pages) {
      const scripts = [
        ...page.html.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi),
      ]
        .filter((m) => !/type\s*=\s*["']application\/json/i.test(m[0]))
        .map((m) => m[1]!);

      expect(scripts.length).toBeGreaterThan(0);
      for (const code of scripts) {
        expect(() => new Function(code)).not.toThrow();
        expect(code).not.toMatch(/\x08/);
      }

      if (page.name.startsWith("workshop")) {
        const joined = scripts.join("\n");
        expect(joined).toContain('cuts.join("\\n")');
        expect(joined).toContain("/\\s+/");
        expect(joined).toContain("setSvgWrappedLabel");
        expect(joined).not.toContain("split(/s+/)");
      }
    }
  });

  it("ships Brand Book tokens, bundled OFL fonts, phone type floor, and 44px tap targets", () => {
    const html = renderWorkshop(richSession(), { live: true, token: "tok_brand" });
    expect(html).toContain("--color-paper: #F7F8FA");
    expect(html).toContain("--color-paper-2: #272F29");
    expect(html).toContain("--color-paper-3: #3A433C");
    expect(html).toContain("--color-ink: #1A221C");
    expect(html).toContain("--color-muted: #5A6B5E");
    expect(html).toContain("--radius-card: 4px");
    expect(html).toContain("--radius-pill: 4px");
    expect(html).toContain(".step-chip {\n  display: inline-flex;");
    expect(html).toContain("min-height: 44px;\n  min-width: 44px;");
    expect(html).toContain(".narrator-select");
    expect(html).toContain(".toast-close {\n  min-height: 44px;\n  min-width: 44px;");
    expect(html).toContain(".rival-pill button {\n  min-height: 44px;\n  min-width: 44px;");
    expect(html).toContain(".cut-chip button {\n  min-height: 44px;\n  min-width: 44px;");
    expect(html).not.toContain("-webkit-line-clamp: 2");
    expect(html).toContain(".guide-banner__text {\n    grid-area: text;\n    font-size: var(--text-base);");
    expect(html).toContain(".narrator-line {\n    font-size: var(--text-base);");
    expect(html).toContain("data:font/woff2;base64,");
    expect(html).toContain("Your pitch page is ready");
    expect(html).toContain("outlined control showing what to click next");
    expect(html).toContain("Step 5 of 8");
    expect(html).toContain('id="step-progress"');
    expect(html).toContain('id="narrator-continue"');
    expect(html).toContain("Tap to continue");
    expect(html).toContain("narratorTrees");
    expect(html).toContain("playTree");
    expect(html).toContain("SPEECH_RATE = 0.78");
    expect(html).toContain("MIN_DWELL_MS = 5200");
    expect(html).toContain("Axis of Better:</strong>");
    expect(html).toContain("Brad Pitt competitor:</strong>");
    expect(html).toContain("that-clause:</strong>");
    expect(html).toContain("paradigm hook:</strong>");
    expect(html).toContain("axis cosplay:</strong>");
    expect(html).toContain("pitch.html:</strong>");
    expect(html).toContain("scroll-margin-top");
    expect(html).toContain(".step-rail ol {\n    display: none;");

    expect(html).toContain("--text-h1: 2rem");
    expect(html).toContain("--text-h1-desktop: 2.5rem");
    expect(html).toContain("--text-body: 1.0625rem");
    expect(html).toContain("font-variation-settings: \"ROND\" 0, \"wdth\" 100, \"slnt\" 0");

    const flexOfl = readFileSync(new URL("../fonts/GoogleSansFlex-OFL.txt", import.meta.url), "utf8");
    const codeOfl = readFileSync(new URL("../fonts/GoogleSansCode-OFL.txt", import.meta.url), "utf8");
    expect(flexOfl).toContain("SIL OPEN FONT LICENSE Version 1.1");
    expect(codeOfl).toContain("SIL OPEN FONT LICENSE Version 1.1");
    expect(flexOfl).toContain("Google Sans Flex");
    expect(codeOfl).toContain("Google Sans Code");
  });
});
