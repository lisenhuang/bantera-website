import assert from "node:assert/strict";
import test from "node:test";
import { dialogueTurns, lineMatch, lineTokens, recognitionLanguage } from "../src/lib/role-play.ts";
import { listenForLine } from "../src/lib/role-play-listener.ts";
import { playLine, timedTurn } from "../src/lib/role-play-audio.ts";

function ready(script, spoken, lang = "en-NZ") {
  return lineMatch(lineTokens(script, lang), lineTokens(spoken, lang)).ready;
}

test("dialogue uses ordered, non-empty long turns and clips overlap", () => {
  const a = { text: "Hello.", startMs: 0, endMs: 1100 };
  const b = { text: "Kia ora!", startMs: 1000, endMs: 2000 };
  assert.deepEqual(dialogueTurns([a, { text: " " }, b]), [{ ...a, endMs: 1000 }, b]);
  for (const bad of [[a], [b, a], [a, a], [a, { ...b, endMs: NaN }]]) {
    assert.deepEqual(dialogueTurns(bad), []);
  }
});

test("75% ordered coverage with a spoken ending, no advancement on a prefix or silence", () => {
  assert.ok(ready("Could we meet tomorrow?", "could I meet tomorrow"));
  assert.ok(!ready("Could we meet tomorrow?", "could we meet"));
  assert.ok(!ready("Could we meet tomorrow?", "meet we could tomorrow"));
  assert.ok(!ready("Yes", ""));
  assert.ok(!ready("...", "yes"));
  assert.ok(!ready("Yes, please", "yes yes yes"));
  assert.ok(ready("Yes, please", "uh yes yes please"));
  assert.ok(ready("We should go home.", "we should we should go we should go home"));
  assert.ok(ready("We should go home.", "we should go home we should go home"));
  assert.ok(!ready("We should go home.", "we should go home we should"));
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

function listen(t) {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const sessions = [];
  const events = [];
  class Speech {
    start() { sessions.push(this); this.onstart(); }
    abort() { this.aborted = true; this.onerror({ error: "aborted" }); this.onend(); }
    result(text, isFinal = true) { this.onresult({ results: [{ 0: { transcript: text }, isFinal }] }); }
  }
  const stop = listenForLine(Speech, "Can you hear me?", "en-NZ", {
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
  tick(2000);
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
  const stop = playLine(media, { startMs: 5000, endMs: 6500 }, complete, assert.fail);
  await Promise.resolve();
  assert.equal(media.currentTime, 5);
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
