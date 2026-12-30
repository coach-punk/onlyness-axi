// src/surface/narrator.ts
// Dry, deep-voiced British documentary narrator (Web Speech API + live captions).
export const NARRATOR_SCRIPTS = {
    paradox_intro: "Observe the marketplace in its natural state. Every competitor insists they taste slightly sweeter. Yet when the blindfold comes off, people reach for the brand they already know.",
    paradox_blind: "Blindfolded, the palate prefers the challenger. Fifty-seven percent choose Pepsi. On paper, the race is won.",
    paradox_branded: "Remove the blindfold, and preference flips to sixty-five percent Coca-Cola. Better on the scoreboard rarely wins the room.",
    arena_intro: "Before we sharpen the knife, let us map the terrain. Name the arena, what you actually offer, and the specific human who buys it.",
    stand_intro: "Ignore your feature list for a moment. Who hurts today, what job are they hiring for, and what does solved look like in their kitchen?",
    axis_intro: "Behold the Axis of Better. Drop your rivals along this line, then place yourself. Watch closely as everyone crowds toward the exact same corner.",
    axis_crowded: "How delightfully crowded. You have parked yourself three pixels away from a rival who sounds remarkably like you.",
    off_axis_intro: "Now for the leap. Leave the horizontal race entirely. Grab your marker and pull it upwards into uncontested territory.",
    off_axis_lifted: "Remarkable. Up here in thin air, the Brad Pitts of your category remain stubbornly glued to the floor below.",
    off_axis_low: "You are still hovering suspiciously close to the floor. A rival could adopt that nuance before luncheon.",
    onlyness_intro: "Time for the sentence. Fill the frame: who you are the only one of, and the paradigm shift no competitor can say with a straight face.",
    onlyness_lint_warn: "Careful now. The rubric detects familiar axis-of-better phrasing. Any polite rival could borrow that adjective.",
    onlyness_brad_pitt: "Listen closely when a generic competitor reads your own claim aloud. Does the room laugh, or nod politely and forget it?",
    truthmode_intro: "Enter truthmode. We test the claim against the rubric, hand it to an imaginary rival, and ask what you are brave enough to cut.",
    truthmode_fail: "A noble draft, yet it breaks under pressure. Step back to off-axis or rewrite the statement before calling it finished.",
    truthmode_pass: "The claim survives the swap. Rivals cannot speak those words without sounding utterly ridiculous.",
    pitch_intro: "Read each piece once more with cold eyes. Confirm satisfaction only when you could defend every line in a crowded room.",
    pitch_open: "And here is the philosophy distilled. Open with the onlyness, trace the four beats in reverse, and close where you began.",
    chill: "You are permitted to stop. Put the kettle on, step away from the desk, and return when your head is clear.",
    done: "The workshop rests complete. Everything that remains is execution, and the courage to leave the wrong features uncut.",
};
/** Branching caption trees. Each cue is a sequence the listener advances by tap. */
export const NARRATOR_TREES = {
    paradox_intro: [
        NARRATOR_SCRIPTS.paradox_intro,
        "This opening matters because a brand that merely tastes better still loses if buyers cannot see themselves in it.",
        "Worked example: Pepsi wins the blind sip, then Coca-Cola wins the moment the label returns. Watch for that reversal, not the score.",
    ],
    paradox_blind: [
        NARRATOR_SCRIPTS.paradox_blind,
        "Stay with the blind result for a moment. A measurable win on the old contest is exactly the trap this workshop is built to escape.",
    ],
    paradox_branded: [
        NARRATOR_SCRIPTS.paradox_branded,
        "Watch the chart, not your pride. The lesson is the flip: identity beat a slightly sweeter formula.",
    ],
    arena_intro: [
        NARRATOR_SCRIPTS.arena_intro,
        "This step matters because coaching without a real market becomes generic advice.",
        "Worked example: Carvana named used-car retail, a glass pickup tower, and first-time buyers avoiding the lot. Watch for a specific buyer, not everyone.",
    ],
    stand_intro: [
        NARRATOR_SCRIPTS.stand_intro,
        "Stand comes before solutions so the later map is about a real hurt, not a feature list.",
        "Worked example: first-time buyers hiring a car without dealer pressure, and solved looks like collecting it from a tower. Watch for the customer's own words.",
    ],
    axis_intro: [
        NARRATOR_SCRIPTS.axis_intro,
        "The Axis of Better is the usual contest: everyone tries to be a bit better on the same scale.",
        "Worked example: used-car lots crowd from sketchy curb to discount warehouse. Drop a Brad Pitt competitor, meaning a lookalike rival, then watch the cluster.",
    ],
    axis_crowded: [
        NARRATOR_SCRIPTS.axis_crowded,
        "That crowding is the point. If a rival can stand where you stand and sound the same, you are still in the old race.",
    ],
    off_axis_intro: [
        NARRATOR_SCRIPTS.off_axis_intro,
        "This leap matters because onlyness lives off the crowded floor, not a few pixels to the right.",
        "Worked example: Carvana left the lot contest and owned a glass vending pickup. Watch the vertical lift, not a synonym of faster or cheaper.",
    ],
    off_axis_lifted: [
        NARRATOR_SCRIPTS.off_axis_lifted,
        "Hold that height. The territory should still make sense if a rival technically scores higher on the old axis.",
    ],
    off_axis_low: [
        NARRATOR_SCRIPTS.off_axis_low,
        "Pull further up, or rename the vertical dimension so it is a ritual, feeling, or model rivals ignore.",
    ],
    onlyness_intro: [
        NARRATOR_SCRIPTS.onlyness_intro,
        "The that-clause is the second half of the sentence. The paradigm hook is the unexpected idea inside it.",
        "Worked example: I am the only car retailer that sells cars from a vending machine. Watch for a claim a rival cannot borrow.",
    ],
    onlyness_lint_warn: [
        NARRATOR_SCRIPTS.onlyness_lint_warn,
        "Axis cosplay is wording that only claims to be better on the old scale. Replace the adjective with a different contest.",
    ],
    onlyness_brad_pitt: [
        NARRATOR_SCRIPTS.onlyness_brad_pitt,
        "If Generic Competitor Inc. can read your line without blushing, the sentence is not onlyness yet.",
    ],
    truthmode_intro: [
        NARRATOR_SCRIPTS.truthmode_intro,
        "Truthmode is the stress test. Pass 2 is the rival swap: put your claim in a competitor's mouth.",
        "Name the itch, the buyer's real frustration, and the sticky handle, the phrase a friend would repeat. Watch for a claim that survives the swap.",
    ],
    truthmode_fail: [
        NARRATOR_SCRIPTS.truthmode_fail,
        "A failed check is useful. Revise the off-axis leap or the sentence before you try to pitch it.",
    ],
    truthmode_pass: [
        NARRATOR_SCRIPTS.truthmode_pass,
        "Now use the prune knife: name what you would cut so the claim stays true.",
    ],
    pitch_intro: [
        NARRATOR_SCRIPTS.pitch_intro,
        "pitch.html is the shareable page that restates the finished claim and walks the four beats in reverse.",
        "Watch each checkbox. Confirm only the beats you could defend in a crowded room.",
    ],
    pitch_open: [
        NARRATOR_SCRIPTS.pitch_open,
        "Stay with the sentence first. Then trace onlyness, off-axis, the refused axis, and the original stand.",
    ],
    chill: [
        NARRATOR_SCRIPTS.chill,
        "Nothing is lost. The session stays saved, and you may return to the same step.",
    ],
    done: [
        NARRATOR_SCRIPTS.done,
        "Open the pitch page when you are ready to hear the reverse walk aloud.",
    ],
};
/** Browser script driving Web Speech API (deep en-GB voice) + caption bar. */
export function narratorClientScript() {
    return `(function () {
  var AUDIO_KEY = "onlyness_narrator_audio";
  var VOICE_KEY = "onlyness_narrator_voice";
  var synth = typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;
  var enabled = false;
  try {
    enabled = localStorage.getItem(AUDIO_KEY) === "1";
  } catch (e) { enabled = false; }

  var selectedUri = "";
  try {
    selectedUri = localStorage.getItem(VOICE_KEY) || "";
  } catch (e) { selectedUri = ""; }

  var lastText = "";
  var tree = [];
  var treeIndex = 0;
  var dwellUntil = 0;
  var dwellTimer = null;
  var speechDone = true;
  var speechGen = 0;
  var speechWatch = null;
  var speechFallback = null;
  var PREFERRED = ["daniel", "arthur", "oliver", "george", "ryan", "uk english male", "serena", "martha", "kate"];
  var SPEECH_RATE = 0.78;
  var MIN_DWELL_MS = 5200;

  function scoreVoice(v) {
    var lang = (v.lang || "").toLowerCase();
    var name = (v.name || "").toLowerCase();
    var score = 0;
    if (lang === "en-gb" || lang === "en_gb") score += 100;
    else if (lang.startsWith("en-au") || lang.startsWith("en-nz") || lang.startsWith("en-ie")) score += 45;
    else if (lang.startsWith("en")) score += 20;
    for (var i = 0; i < PREFERRED.length; i++) {
      if (name.indexOf(PREFERRED[i]) >= 0) {
        score += 60 - i * 4;
        break;
      }
    }
    if (name.indexOf("male") >= 0) score += 25;
    if (v.localService) score += 10;
    return score;
  }

  function listVoices() {
    if (!synth) return [];
    var all = synth.getVoices() || [];
    return all.slice().sort(function (a, b) {
      return scoreVoice(b) - scoreVoice(a);
    });
  }

  function pickVoice() {
    var voices = listVoices();
    if (!voices.length) return null;
    if (selectedUri) {
      for (var i = 0; i < voices.length; i++) {
        if (voices[i].voiceURI === selectedUri) return voices[i];
      }
    }
    return voices[0];
  }

  function populateSelect() {
    var sel = document.getElementById("narrator-voice-select");
    if (!sel) return;
    var voices = listVoices();
    if (!voices.length) {
      sel.innerHTML = '<option value="">Captions only</option>';
      sel.disabled = true;
      return;
    }
    sel.disabled = false;
    var active = pickVoice();
    sel.innerHTML = "";
    voices.slice(0, 18).forEach(function (v) {
      var opt = document.createElement("option");
      opt.value = v.voiceURI;
      opt.textContent = v.name + " (" + v.lang + ")";
      if (active && v.voiceURI === active.voiceURI) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  function updateToggleUi() {
    var btn = document.getElementById("narrator-toggle");
    if (!btn) return;
    btn.setAttribute("aria-pressed", enabled ? "true" : "false");
    var label = btn.querySelector("[data-label]");
    if (label) label.textContent = enabled ? "Voice on" : "Voice off";
    else btn.textContent = enabled ? "Voice on" : "Voice off";
  }

  function setCaption(text) {
    var el = document.getElementById("narrator-line");
    if (el && text) el.textContent = text;
  }

  function dwellMs(text) {
    var words = String(text || "").trim().split(/\\s+/).filter(Boolean).length;
    return Math.max(MIN_DWELL_MS, words * 420);
  }

  function canAdvance() {
    return Date.now() >= dwellUntil && speechDone;
  }

  function syncContinueUi() {
    var btn = document.getElementById("narrator-continue");
    var status = document.getElementById("narrator-beat-status");
    var more = treeIndex < tree.length - 1;
    if (status) {
      status.textContent = tree.length > 1 ? ("Beat " + (treeIndex + 1) + " of " + tree.length) : "";
    }
    if (!btn) return;
    if (!more) {
      btn.hidden = true;
      btn.disabled = true;
      return;
    }
    btn.hidden = false;
    btn.disabled = !canAdvance();
    btn.textContent = canAdvance() ? "Tap to continue" : "Read this beat";
  }

  function armDwell(text) {
    dwellUntil = Date.now() + dwellMs(text);
    if (dwellTimer) clearTimeout(dwellTimer);
    dwellTimer = setTimeout(syncContinueUi, dwellMs(text) + 30);
    syncContinueUi();
  }

  function clearSpeechTimers() {
    if (speechWatch) {
      clearTimeout(speechWatch);
      speechWatch = null;
    }
    if (speechFallback) {
      clearTimeout(speechFallback);
      speechFallback = null;
    }
  }

  function markSpeechDone(gen) {
    if (gen !== speechGen) return;
    speechDone = true;
    clearSpeechTimers();
    syncContinueUi();
  }

  function speakNow(text) {
    if (!text) return;
    lastText = text;
    setCaption(text);
    speechGen += 1;
    var gen = speechGen;
    clearSpeechTimers();
    speechDone = !enabled || !synth;
    armDwell(text);
    if (!enabled || !synth) return;
    try {
      synth.cancel();
      var utt = new SpeechSynthesisUtterance(text);
      var voice = pickVoice();
      if (voice) {
        utt.voice = voice;
        utt.lang = voice.lang || "en-GB";
      } else {
        utt.lang = "en-GB";
      }
      utt.pitch = 0.86;
      utt.rate = SPEECH_RATE;
      speechDone = false;
      utt.onend = function () {
        markSpeechDone(gen);
      };
      utt.onerror = function () {
        markSpeechDone(gen);
      };
      speechWatch = setTimeout(function () {
        if (gen !== speechGen || speechDone) return;
        if (!synth.speaking && !synth.pending) markSpeechDone(gen);
      }, 1800);
      var speechCapAt = Date.now() + Math.max(20000, Math.ceil(String(text).length / (12 * SPEECH_RATE)) * 1000 + 8000);
      var armSpeechFallback = function () {
        speechFallback = setTimeout(function () {
          if (gen !== speechGen || speechDone) return;
          if (synth && (synth.speaking || synth.pending) && Date.now() < speechCapAt) {
            armSpeechFallback();
            return;
          }
          markSpeechDone(gen);
        }, 1000);
      };
      speechFallback = setTimeout(armSpeechFallback, Math.max(dwellMs(text), 12000) + 4000);
      synth.speak(utt);
    } catch (e) {
      markSpeechDone(gen);
    }
  }

  function showBeat() {
    if (!tree.length) return;
    speakNow(tree[treeIndex] || "");
  }

  function playTree(beats) {
    tree = Array.isArray(beats) ? beats.filter(Boolean) : [];
    treeIndex = 0;
    showBeat();
  }

  function advanceTree() {
    if (!canAdvance()) return false;
    if (treeIndex >= tree.length - 1) return false;
    treeIndex += 1;
    showBeat();
    return true;
  }

  function bindControls() {
    populateSelect();
    updateToggleUi();
    var toggle = document.getElementById("narrator-toggle");
    if (toggle) {
      toggle.addEventListener("click", function () {
        enabled = !enabled;
        try { localStorage.setItem(AUDIO_KEY, enabled ? "1" : "0"); } catch (e) {}
        updateToggleUi();
        if (enabled) {
          var current = lastText || (document.getElementById("narrator-line") || {}).textContent || "";
          if (current) speakNow(current);
        } else if (synth) {
          try { synth.cancel(); } catch (e) {}
          speechGen += 1;
          markSpeechDone(speechGen);
        }
      });
    }
    var replay = document.getElementById("narrator-replay");
    if (replay) {
      replay.addEventListener("click", function () {
        var current = lastText || (document.getElementById("narrator-line") || {}).textContent || "";
        if (!current) return;
        enabled = true;
        try { localStorage.setItem(AUDIO_KEY, "1"); } catch (e) {}
        updateToggleUi();
        speakNow(current);
      });
    }
    var cont = document.getElementById("narrator-continue");
    if (cont) {
      cont.addEventListener("click", function () {
        advanceTree();
      });
    }
    var expand = document.getElementById("narrator-expand");
    if (expand) {
      expand.addEventListener("click", function () {
        var bar = document.querySelector(".narrator-bar");
        if (!bar) return;
        var open = bar.classList.toggle("is-expanded");
        expand.setAttribute("aria-expanded", open ? "true" : "false");
        expand.textContent = open ? "Collapse" : "Expand";
        if (typeof window.dispatchEvent === "function") {
          window.dispatchEvent(new Event("resize"));
        }
      });
    }
    var sel = document.getElementById("narrator-voice-select");
    if (sel) {
      sel.addEventListener("change", function () {
        selectedUri = sel.value || "";
        try { localStorage.setItem(VOICE_KEY, selectedUri); } catch (e) {}
        if (enabled && lastText) speakNow(lastText);
      });
    }
    syncContinueUi();
  }

  if (synth && typeof synth.addEventListener === "function") {
    synth.addEventListener("voiceschanged", populateSelect);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindControls);
  } else {
    bindControls();
  }

  window.OnlynessNarrator = {
    say: function (text) {
      tree = text ? [text] : [];
      treeIndex = 0;
      speakNow(text);
    },
    playTree: function (beats) { playTree(beats); },
    advance: function () { return advanceTree(); },
    replay: function () {
      enabled = true;
      updateToggleUi();
      speakNow(lastText || (document.getElementById("narrator-line") || {}).textContent || "");
    },
    enable: function () {
      enabled = true;
      try { localStorage.setItem(AUDIO_KEY, "1"); } catch (e) {}
      updateToggleUi();
    },
    isEnabled: function () { return enabled; },
    setVoice: function (uri) { selectedUri = uri; },
    rate: SPEECH_RATE,
    minDwellMs: MIN_DWELL_MS
  };
})();`;
}
