import type { Turn } from "./role-play.ts";

// Reuse one media element for the whole lesson, including on mobile browsers
// that grant autoplay to a specific element after the initial user gesture.
export function playLine(media: HTMLAudioElement, turn: Turn, complete: () => void, failed: () => void, onTime?: (ms: number) => void) {
  let active = true;
  let frame = 0;
  const watchdog = setTimeout(fail, turn.endMs - turn.startMs + 20000);
  function stop() {
    if (!active) return;
    active = false;
    clearTimeout(watchdog);
    cancelAnimationFrame(frame);
    media.removeEventListener("ended", finish);
    media.removeEventListener("error", fail);
    media.removeEventListener("timeupdate", check);
    media.pause();
  }
  function finish() {
    if (!active) return;
    stop();
    complete();
  }
  function fail() {
    if (!active) return;
    stop();
    failed();
  }
  function check() {
    if (!active || media.seeking) return;
    const ms = media.currentTime * 1000;
    if (ms >= turn.endMs) finish();
    else onTime?.(ms);
  }
  function tick() {
    check();
    if (active) frame = requestAnimationFrame(tick);
  }
  media.addEventListener("ended", finish);
  media.addEventListener("error", fail);
  media.addEventListener("timeupdate", check);
  try {
    if (media.error) media.load();
    media.currentTime = turn.startMs / 1000;
    media.play().then(() => { if (active) tick(); }, fail);
  } catch {
    fail();
  }
  return stop;
}

export function timedTurn(cue: Turn, progress: (value: number) => void, done: () => void) {
  const duration = Math.max(4500, (cue.endMs - cue.startMs) * 1.65 + 1500);
  const start = performance.now();
  const interval = setInterval(() => {
    const ratio = (performance.now() - start) / duration;
    if (ratio >= 1) {
      clearInterval(interval);
      done();
    } else progress(ratio);
  }, 100);
  return () => clearInterval(interval);
}
