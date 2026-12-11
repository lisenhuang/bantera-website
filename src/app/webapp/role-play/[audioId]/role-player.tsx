"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { groupSpeakerTurns, type Turn } from "@/lib/role-play";
import { playLine, timedTurn } from "@/lib/role-play-audio";
import { browserRecognition, listenForLine } from "@/lib/role-play-listener";
import { activeUnitAt, mapCueWords, type TimedWord } from "@/lib/subtitle-words";
import { DialogueTranscript } from "./dialogue-transcript";

type Phase = "choose" | "starting" | "listen" | "timed" | "partner" | "example" | "paused" | "done";
const roles = ["Speaker A", "Speaker B"];
const primary = "w-full rounded-2xl bg-amber-400 px-5 py-4 font-black text-slate-950 transition hover:bg-amber-300";
const secondary = "rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-bold text-slate-700 hover:border-amber-400";
const subscribe = () => () => {};

export function RolePlayer({ sourceTurns, adjustable, language, src, wordTiming }: { sourceTurns: Turn[]; adjustable: boolean; wordTiming?: TimedWord[] | null; language: string; src: string }) {
  const [starts, setStarts] = useState(() => new Set(sourceTurns.map(cue => cue.startMs)));
  const turns = useMemo(() => adjustable ? groupSpeakerTurns(sourceTurns, starts) : sourceTurns,
    [adjustable, sourceTurns, starts]);
  const supported = useSyncExternalStore(subscribe, () => Boolean(browserRecognition()), () => true);
  const [timed, setTimed] = useState(false);
  const [role, setRole] = useState(0);
  const [phase, setPhase] = useState<Phase>("choose");
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [hint, setHint] = useState("");
  const media = useRef<HTMLAudioElement>(null);
  const cancel = useRef<(() => void) | undefined>(undefined);
  const useTimer = timed || !supported;
  const mine = index % 2 === role;
  const [matches, setMatches] = useState<Record<number, number[]>>({});
  const [playback, setPlayback] = useState<{ words: ReturnType<typeof mapCueWords>; unit: number } | null>(null);

  function pause(reason = "") {
    cancel.current?.();
    setHint(reason);
    setPhase("paused");
  }

  useEffect(() => {
    if (phase === "choose" || phase === "paused" || phase === "done") return;
    function onHidden() {
      if (document.hidden) pause();
    }
    function onLeave() { pause(); }
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", onLeave);
    };
  }, [phase]);

  useEffect(() => () => cancel.current?.(), []);

  function run(i: number, example = false, timer = useTimer) {
    cancel.current?.();
    setProgress(0);
    setPlayback(null);
    setHint("");
    if (i >= turns.length) {
      setPhase("done");
      return;
    }
    setIndex(i);
    const cue = turns[i];
    if (i % 2 !== role || example) {
      setPhase(example ? "example" : "partner");
      const words = mapCueWords(cue.text, wordTiming, cue);
      let lastUnit: number | null = null;
      cancel.current = playLine(media.current!, cue, () => {
        // Let the last sound leave the speakers before opening the microphone.
        setPlayback(null);
        const gap = setTimeout(() => run(example ? i : i + 1, false, timer), 220);
        cancel.current = () => clearTimeout(gap);
      }, () => pause("Couldn’t play the lesson audio. Check your connection and resume."), ms => {
        const unit = activeUnitAt(words.units, ms);
        if (lastUnit !== unit) {
          lastUnit = unit;
          setPlayback(unit === null ? null : { words, unit });
        }
      });
      return;
    }

    setMatches(previous => ({ ...previous, [i]: [] }));
    const Recognition = browserRecognition();
    if (timer || !Recognition) {
      setPhase("timed");
      cancel.current = timedTurn(cue, setProgress, () => run(i + 1, false, true));
      return;
    }
    setPhase("starting");
    cancel.current = listenForLine(Recognition, cue.text, language, {
      listening: () => setPhase("listen"),
      match: (amount, partial, words) => {
        setMatches(previous => ({ ...previous, [i]: words }));
        setProgress(amount);
        setHint(partial ? "Take your time. Keep going or say the line again." : "");
      },
      complete: () => run(i + 1),
      pause,
    });
  }

  function start(i: number, timer = useTimer) {
    // If the learner opens the scene, unlock playback during this user gesture.
    const audio = media.current!;
    if (i % 2 === role && audio.paused) {
      audio.muted = true;
      void audio.play().catch(() => {});
      audio.pause();
      audio.muted = false;
    }
    run(i, false, timer);
  }

  const status = {
    starting: "Starting microphone…", listen: "Listening", timed: "Timed turn",
    partner: "Partner speaking", example: "Listen to your line", paused: "Paused", choose: "", done: "",
  }[phase];

  return (
    <>
      <audio ref={media} src={src} preload="auto" playsInline hidden />
      {phase === "choose" ? (
        <section className="space-y-5">
          <div>
            <h2 className="text-3xl font-black tracking-tight">Choose your role</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Take turns with the original recording. Speaker A goes first.</p>
          </div>
          {adjustable && sourceTurns.length > 2 && <details className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <summary className="cursor-pointer text-sm font-bold">Adjust speaker turns</summary>
            <p className="my-2 text-sm text-slate-600">Check the start of each new speaker’s turn. Uncheck a cue to keep it with the previous speaker.</p>
            <fieldset className="max-h-52 space-y-1 overflow-auto">
              <legend className="sr-only">Starts of speaker turns</legend>
              {sourceTurns.map((cue, i) => <label key={cue.startMs} className="flex items-baseline gap-2 py-1 text-sm">
                <input type="checkbox" checked={starts.has(cue.startMs)}
                  disabled={i === 0 || (starts.size === 2 && starts.has(cue.startMs))}
                  onChange={event => {
                    const next = new Set(starts);
                    if (event.target.checked) next.add(cue.startMs);
                    else next.delete(cue.startMs);
                    setStarts(next);
                  }} />
                <span>{i + 1}. {cue.text}</span>
              </label>)}
            </fieldset>
          </details>}
          <fieldset className="space-y-3">
            <legend className="sr-only">Your part in the dialogue</legend>
            {roles.map((name, i) => (
              <label key={name} className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition ${role === i ? "border-amber-400 bg-amber-50" : "border-slate-200 bg-white hover:border-slate-400"}`}>
                <input type="radio" name="role" className="mt-1 size-5 shrink-0 accent-slate-950" checked={role === i} onChange={() => setRole(i)} />
                <span className="min-w-0">
                  <span className="font-bold">{name}</span>
                  <span dir="auto" lang={language} className="mt-1 line-clamp-2 text-sm leading-6 text-slate-600">{turns[i].text}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <div className="space-y-2">
            {supported && <label className="flex cursor-pointer items-center gap-2 font-semibold">
              <input type="checkbox" className="size-5 accent-slate-950" checked={!timed} onChange={e => setTimed(!e.target.checked)} />
              Wait for my voice
            </label>}
            <p className="text-sm leading-6 text-slate-600">
              {useTimer ? `${supported ? "" : "Speech recognition is unavailable here. "}Timed mode gives you a longer gap to read each line without a microphone.`
                : "Read your whole turn aloud. Recognized words turn green. Your partner takes over at 80% of the turn."}
            </p>
            {!useTimer && <p className="text-xs leading-5 text-slate-500">Your browser may send audio to its speech service. Bantera doesn’t store your voice or transcript.</p>}
          </div>
          <button type="button" className={primary} onClick={() => { setMatches({}); start(0); }}>Start {useTimer ? "timed " : ""}role-play →</button>
        </section>
      ) : phase === "done" ? (
        <section className="space-y-5 rounded-3xl bg-slate-950 p-6 text-center text-white">
          <h2 role="status" className="text-3xl font-black">Scene complete</h2>
          <p className="text-slate-300">You played {roles[role]}. Try the other side of the conversation.</p>
          <button type="button" className={primary} onClick={() => { setMatches({}); start(0); }}>Practise again</button>
          <button type="button" className="p-3 font-bold" onClick={() => { setRole(1 - role); setPhase("choose"); }}>Switch roles</button>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex items-center justify-between text-sm font-semibold text-slate-600">
            <span>Playing {roles[role]}</span>
            <span className="tabular-nums">Turn {index + 1} of {turns.length}</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
            <div className="h-full bg-amber-400 transition-all" style={{ width: `${100 * (index + 1) / turns.length}%` }} />
          </div>
          <div className="flex items-center justify-between gap-3 text-sm font-semibold">
            <span role="status">{status}</span>
            {mine && !useTimer && phase !== "example" && <span>{Math.floor(progress * 100)}% matched · 80% goal</span>}
          </div>
          {mine && phase !== "example" && <progress aria-label={useTimer ? "Timed reading turn" : "Words matched"}
            value={progress} max={1} className={`block h-1.5 w-full ${useTimer ? "accent-amber-500" : "accent-emerald-600"}`} />}
          {hint && <p role="status" className="text-sm leading-6 text-slate-700">{hint}</p>}
          {phase === "paused" ? (
            <div className="grid gap-2">
              <button type="button" className={primary} onClick={() => start(index)}>Resume this line</button>
              {!useTimer && mine && <button type="button" className={secondary} onClick={() => { setTimed(true); start(index, true); }}>Continue without microphone</button>}
              <button type="button" className={secondary} onClick={() => setPhase("choose")}>Choose roles again</button>
            </div>
          ) : (
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" className={secondary} onClick={() => pause()}>Pause</button>
              <button type="button" className={secondary} onClick={() => run(index, mine)}>{mine ? "Hear my line" : "Replay"}</button>
              <button type="button" className={secondary} onClick={() => run(index + 1)}>Skip line</button>
            </div>
          )}
        </section>
      )}
      <DialogueTranscript turns={turns} language={language} role={role}
        active={phase === "choose" || phase === "done" ? null : index}
        matches={phase === "choose" ? {} : matches}
        playback={phase === "partner" || phase === "example" ? playback : null} />
    </>
  );
}
