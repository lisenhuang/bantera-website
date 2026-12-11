import { lineMatch, lineTokens, scriptWords } from "./role-play.ts";

type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
interface Recogniser {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onstart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onresult: ((event: { results: ArrayLike<SpeechResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
}
type Recognition = new () => Recogniser;

export function browserRecognition() {
  const browser = window as Window & { SpeechRecognition?: Recognition; webkitSpeechRecognition?: Recognition };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

const errors: Record<string, string> = {
  "not-allowed": "Allow microphone access in your browser, then resume.",
  "service-not-allowed": "Your browser has blocked speech recognition.",
  "audio-capture": "Check that your microphone is connected and available.",
  "language-not-supported": "Your browser cannot recognise this language.",
  network: "Speech recognition lost its connection. Check your network and resume.",
};

type Events = {
  listening: () => void;
  match: (progress: number, hint: boolean, matchedWords: number[]) => void;
  complete: () => void;
  pause: (reason: string) => void;
};

// One lifetime per learner turn. No transcript leaves this closure or enters UI state.
export function listenForLine(Recognition: Recognition, text: string, language: string, events: Events) {
  const expected = scriptWords(text, language);
  const historyLimit = Math.max(12, expected.reduce((n, w) => n + w.tokens.length, 0) * 2);
  let current: Recogniser | undefined;
  let stopped = false;
  let history: string[] = [];
  let quickEnds = 0;
  let reply: ReturnType<typeof setTimeout> | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let idle: ReturnType<typeof setTimeout> | undefined;

  function stop() {
    stopped = true;
    clearTimeout(reply);
    clearTimeout(retry);
    clearTimeout(idle);
    const active = current;
    current = undefined;
    active?.abort();
  }

  function fail(message: string) {
    stop();
    events.pause(message);
  }

  function resetIdle() {
    clearTimeout(idle);
    idle = setTimeout(() => fail("Paused for a break. Resume when you’re ready."), 45000);
  }

  function connect() {
    if (stopped) return;
    const speech = new Recognition();
    current = speech;
    speech.lang = language;
    speech.continuous = true;
    speech.interimResults = true;
    const started = Date.now();
    let heard: string[] = [];
    let ready = false;
    let ended = false;
    const cancelReply = () => {
      clearTimeout(reply);
      reply = undefined;
    };
    const settle = (delay: number) => {
      if (!ready || reply !== undefined) return;
      reply = setTimeout(() => {
        stop();
        events.complete();
      }, delay);
    };
    speech.onstart = () => {
      if (speech === current) events.listening();
    };
    speech.onspeechstart = () => {
      if (speech !== current) return;
      cancelReply();
      ready = false;
      ended = false;
      resetIdle();
    };
    speech.onspeechend = () => {
      if (speech !== current) return;
      ended = true;
      settle(900);
    };
    speech.onresult = ({ results }) => {
      if (speech !== current) return;
      resetIdle();
      cancelReply();
      // Interim hypotheses replace earlier ones. Rebuild from this session's
      // result list instead of appending every event and counting words twice.
      const parts = Array.from(results);
      heard = lineTokens(parts.map(part => part[0].transcript).join(" "), language);
      const match = lineMatch(expected, history.concat(heard));
      ready = match.ready;
      const final = parts.at(-1)?.isFinal === true;
      events.match(match.progress, final && !ready, match.matchedWords);
      settle(final || ended ? 650 : 900);
    };
    speech.onerror = ({ error }) => {
      if (speech !== current || error === "no-speech") return;
      fail(errors[error] ?? "Speech recognition stopped. Resume to try again.");
    };
    speech.onend = () => {
      if (speech !== current) return;
      current = undefined;
      if (ready) {
        settle(650);
        return;
      }
      history = history.concat(heard).slice(-historyLimit);
      quickEnds = Date.now() - started < 1200 && !heard.length ? quickEnds + 1 : 0;
      if (quickEnds >= 3) {
        fail("The microphone keeps disconnecting. Check your browser settings.");
        return;
      }
      retry = setTimeout(connect, 250);
    };
    try {
      speech.start();
    } catch {
      current = undefined;
      fail("Couldn’t start the microphone. Resume to try again.");
    }
  }

  resetIdle();
  connect();
  return stop;
}
