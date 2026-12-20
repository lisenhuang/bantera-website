import assert from "node:assert/strict";
import test from "node:test";
import { dialogueTurns, lineMatch, lineTokens, scriptWords, recognitionLanguage } from "../src/lib/role-play.ts";
import { listenForLine } from "../src/lib/role-play-listener.ts";
import { playLine, timedTurn } from "../src/lib/role-play-audio.ts";

function ready(script, spoken, lang = "en-NZ") {
  return lineMatch(scriptWords(script, lang), lineTokens(spoken, lang)).ready;
}

test("dialogue uses ordered, non-empty long turns and clips overlap", () => {
  const a = { text: "Hello.", startMs: 0, endMs: 1100 };
  const b = { text: "Kia ora!", startMs: 1000, endMs: 2000 };
  assert.deepEqual(dialogueTurns([a, { text: " " }, b]), [{ ...a, endMs: 1000 }, b]);
  for (const bad of [[a], [b, a], [a, a], [a, { ...b, endMs: NaN }]]) {
    assert.deepEqual(dialogueTurns(bad), []);
  }
});

test("80% ordered word coverage advances without requiring the ending", () => {
  assert.ok(!ready("Could we meet tomorrow?", "could I meet tomorrow"));
  assert.ok(ready("Can we meet tomorrow morning?", "can we meet tomorrow"));
  assert.ok(!ready("Could we meet tomorrow?", "could we meet"));
  assert.ok(!ready("Could we meet tomorrow?", "meet we could tomorrow"));
  assert.ok(!ready("Yes", ""));
  assert.ok(!ready("...", "yes"));
  assert.ok(!ready("Yes, please", "yes yes yes"));
  assert.ok(ready("Yes, please", "uh yes yes please"));
  assert.ok(ready("We should go home.", "we should we should go we should go home"));
  assert.ok(ready("We should go home.", "we should go home we should go home"));
  assert.ok(ready("We should go home.", "we should go home we should"));
  assert.ok(!ready("Can I go go?", "can I go"));
});

test("recognition languages, punctuation, accents and scripts", () => {
  assert.equal(recognitionLanguage("en_nz"), "en-NZ");
  assert.equal(recognitionLanguage("en-UK"), "en-GB");
  assert.ok(ready("I’m at the café.", "I'm at the cafe"));
  assert.ok(ready("I’m ready.", "I am ready"));
  assert.ok(ready("We cannot go.", "we can’t go"));
  assert.ok(ready("I will go", "I'll go"));
  assert.ok(ready("你好吗？", "你 好 吗", "zh-CN"));
  assert.ok(ready("今日は晴れです。", "今日は 晴れです", "ja"));
  assert.ok(!ready("今天的天气很好", "今天的天气", "zh-CN"));
  assert.ok(ready("नमस्ते दुनिया", "नमस्ते दुनिया", "hi"));
});

test("green word indices preserve gaps, contractions, punctuation and repeats", () => {
  const text = "I’m sure, very very sure.";
  const words = scriptWords(text, "en-NZ");
  assert.deepEqual(words.map(w => text.slice(w.start, w.end)), ["I’m", "sure", "very", "very", "sure"]);
  const match = spoken => lineMatch(words, lineTokens(spoken, "en-NZ"));
  assert.deepEqual(match("I am sure very sure"), { matchedWords: [0, 1, 2, 4], progress: 0.8, ready: true });
  assert.deepEqual(match("I sure very sure").matchedWords, [1, 2, 4]);
});

function listen(t, script = "Can you hear me?") {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const sessions = [];
  const events = [];
  class Speech {
    start() { sessions.push(this); this.onstart(); }
    abort() { this.aborted = true; this.onerror({ error: "aborted" }); this.onend(); }
    result(text, isFinal = true) { this.onresult({ results: [{ 0: { transcript: text }, isFinal }] }); }
  }
  const stop = listenForLine(Speech, script, "en-NZ", {
    listening: () => events.push("listening"),
    match: (value) => events.push(value),
    complete: () => events.push("complete"),
    pause: reason => events.push(reason),
  });
  t.after(stop);
  return { sessions, events, stop, tick: ms => t.mock.timers.tick(ms) };
}

test("interim revisions never add up to a phantom final match", t => {
  const { sessions: [s], events, tick } = listen(t);
  s.result("can you hear me", false);
  tick(350);
  s.result("can you hear", false);
  s.result("me");
  s.onspeechend();
  tick(2000);
  assert.equal(events.at(-1), 0.25);
  s.result("can you hear me");
  tick(649);
  assert.equal(s.aborted, undefined);
  tick(1);
  assert.ok(s.aborted);
  s.onend();
  s.result("can you hear me");
  tick(5000);
  assert.equal(events.filter(e => e === "complete").length, 1);
});

test("stable 80% interim result advances once and reports the actual matches", t => {
  const { sessions: [s], events, tick } = listen(t, "Can you still hear me?");
  s.result("can you hear", false);
  tick(1000);
  assert.equal(events.at(-1), 0.6);
  s.result("can you hear me", false);
  assert.equal(events.at(-1), 0.8);
  tick(900);
  assert.equal(events.at(-1), "complete");
  assert.ok(s.aborted);
});

test("a restart during the reply delay holds the partner back", t => {
  const { sessions: [s], events, tick } = listen(t);
  s.result("can you hear me");
  tick(450);
  s.onspeechstart();
  tick(1000);
  assert.ok(!events.includes("complete"));
  s.result("can you hear me");
  tick(700);
  assert.equal(events.at(-1), "complete");
});

test("browser session ends during a pause, retains progress and ignores old callbacks", t => {
  const { sessions, events, tick } = listen(t);
  sessions[0].result("can you");
  sessions[0].onend();
  tick(300);
  sessions[0].result("can you hear me");
  sessions[1].result("hear me");
  sessions[1].onend();
  tick(700);
  assert.equal(events.at(-1), "complete");
  assert.equal(sessions.length, 2);
});

test("permission errors pause once and never reopen the microphone", t => {
  const { sessions, events, tick } = listen(t);
  sessions[0].onerror({ error: "not-allowed" });
  tick(50000);
  assert.match(events.at(-1), /Allow microphone/);
  assert.equal(sessions.length, 1);
});

test("leaving a turn cancels pending recognition and partner response", t => {
  const { sessions: [s], events, stop, tick } = listen(t);
  s.result("can you hear me");
  stop();
  tick(50000);
  assert.ok(s.aborted);
  assert.ok(!events.includes("complete"));
});

test("silence is never counted as success", t => {
  const { events, tick } = listen(t);
  tick(45000);
  assert.match(events.at(-1), /Paused for a break/);
});

test("partner playback stops at the boundary and ignores later media events", async t => {
  const media = Object.assign(new EventTarget(), {
    play: async () => {}, pause: t.mock.fn(), seeking: true, currentTime: 0,
  });
  const complete = t.mock.fn();
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};
  t.after(() => { delete globalThis.requestAnimationFrame; delete globalThis.cancelAnimationFrame; });
  const onTime = t.mock.fn();
  const stop = playLine(media, { startMs: 5000, endMs: 6500 }, complete, assert.fail, onTime);
  await Promise.resolve();
  assert.equal(media.currentTime, 5);
  assert.equal(onTime.mock.callCount(), 0);
  media.seeking = false;
  media.currentTime = 5.25;
  media.dispatchEvent(new Event("timeupdate"));
  assert.deepEqual(onTime.mock.calls[0].arguments, [5250]);
  media.seeking = true;
  media.currentTime = 6.5;
  media.dispatchEvent(new Event("timeupdate"));
  assert.equal(complete.mock.callCount(), 0);
  media.seeking = false;
  media.dispatchEvent(new Event("timeupdate"));
  media.dispatchEvent(new Event("ended"));
  stop();
  assert.equal(complete.mock.callCount(), 1);
  assert.equal(media.pause.mock.callCount(), 1);
});

test("timed mode leaves a reading gap and can be cancelled", t => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  let now = 0;
  t.mock.method(performance, "now", () => now);
  const done = t.mock.fn();
  const start = () => timedTurn({ startMs: 0, endMs: 1000 }, () => {}, done);
  start()();
  start();
  now = 4400;
  t.mock.timers.tick(100);
  assert.equal(done.mock.callCount(), 0);
  now = 4500;
  t.mock.timers.tick(200);
  assert.equal(done.mock.callCount(), 1);
});

test("the role player follows full script turns, even when main and short cues are identical", async () => {
  const { rolePlayLesson } = await import("../src/lib/role-play-lesson.ts");
  const cues = ["Hi, Tom.", "The warning light came on.", "Morning!", "Tell me more."].map(
    (text, index) => ({ index, text, startMs: index * 1400, endMs: index * 1400 + 1300 }));
  const lesson = { id: "test", transcriptCues: cues, transcriptShortCues: cues,
    dialogueLines: ["Hi, Tom. The warning light came on.", "Morning! Tell me more."] };
  const { turns } = rolePlayLesson(lesson);
  assert.deepEqual(turns, [
    { startMs: 0, endMs: 2700, text: lesson.dialogueLines[0] },
    { startMs: 2800, endMs: 5500, text: lesson.dialogueLines[1] },
  ]);
  assert.equal(ready(turns[0].text, cues[0].text), false);
  assert.equal(ready(turns[0].text, lesson.dialogueLines[0]), true);
  assert.deepEqual(rolePlayLesson({ ...lesson, dialogueLines: ["different", "script"] }).turns,
    dialogueTurns(cues));
  assert.deepEqual(rolePlayLesson({ ...lesson, dialogueLines: [lesson.dialogueLines.join(" ")] }).turns, []);
  assert.deepEqual(rolePlayLesson({ ...lesson, transcriptCues: [] }).turns, []);
});

test("Maya's introduction stays together and the reply goes to the other role", async () => {
  const { rolePlayLesson } = await import("../src/lib/role-play-lesson.ts");
  const dialogueLines = ["I need coffee before work.", "I'm Maya, by the way.",
    "I work at the book shop across the street.", "Nice to meet you, Maya."];
  const transcriptCues = dialogueLines.map((text, index) => ({
    index, text, startMs: index * 1000, endMs: index * 1000 + 800,
    speakerId: [2, 1, 1, 2][index], turnId: [1, 2, 2, 3][index],
  }));
  const lesson = { id: "coffee", dialogueLines, transcriptCues };
  assert.deepEqual(rolePlayLesson(lesson), {
    adjustable: false,
    turns: [
      { startMs: 0, endMs: 800, text: dialogueLines[0] },
      { startMs: 1000, endMs: 2800, text: dialogueLines.slice(1, 3).join("\n") },
      { startMs: 3000, endMs: 3800, text: dialogueLines[3] },
    ],
  });
  assert.equal(transcriptCues.length, 4);
  const speakersOnly = transcriptCues.map(cue => ({ ...cue, turnId: null }));
  assert.deepEqual(rolePlayLesson({ ...lesson, transcriptCues: speakersOnly }), rolePlayLesson(lesson));
  for (const change of [{ speakerId: null }, { speakerId: 3 }, { turnId: 3 }, { turnId: null }]) {
    const incomplete = transcriptCues.map((cue, i) => i === 2 ? { ...cue, ...change } : cue);
    assert.deepEqual(rolePlayLesson({ ...lesson, transcriptCues: incomplete }),
      { turns: dialogueTurns(incomplete), adjustable: true });
  }
});

test("joining fragments keeps text, timing gaps and the last speaker's full turn", async () => {
  const { groupSpeakerTurns } = await import("../src/lib/role-play.ts");
  const input = ["a", "b", "c", "d"].map((text, i) => ({ text, startMs: 10*i, endMs: 10*i+7 }));
  const turns = groupSpeakerTurns(input, new Set([0, 20]));
  assert.deepEqual(turns, [{ text: "a\nb", startMs: 0, endMs: 17 }, { text: "c\nd", startMs: 20, endMs: 37 }]);
  assert.equal(input[0].text, "a");
});
