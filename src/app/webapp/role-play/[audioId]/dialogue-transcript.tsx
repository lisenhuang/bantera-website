import { Fragment, useEffect, useRef } from "react";
import { scriptWords, type Turn } from "@/lib/role-play";
import type { mapCueWords } from "@/lib/subtitle-words";

type Props = {
  turns: Turn[];
  language: string;
  role: number;
  active: number | null;
  matches: Record<number, number[]>;
  playback: { words: ReturnType<typeof mapCueWords>; unit: number | null } | null;
};

function highlightedText(text: string, words: { start: number; end: number }[], highlighted: Set<number>, style: string) {
  return words.map((word, i) => (
    <Fragment key={word.start}>
      {text.slice(i ? words[i - 1].end : 0, word.start)}
      {highlighted.has(i) ? <mark className={style}>{text.slice(word.start, word.end)}</mark> : text.slice(word.start, word.end)}
      {i === words.length - 1 && text.slice(word.end)}
    </Fragment>
  ));
}

export function DialogueTranscript({ turns, language, role, active, matches, playback }: Props) {
  const list = useRef<HTMLOListElement>(null);
  const current = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const box = list.current;
    const row = current.current;
    if (!box || !row) return;
    const top = row.getBoundingClientRect().top - box.getBoundingClientRect().top;
    box.scrollTo({
      top: box.scrollTop + top - Math.max(0, (box.clientHeight - row.offsetHeight) / 2),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }, [active]);

  return (
    <section className="mt-6">
      <h2 id="dialogue-heading" className="mb-2 text-lg font-black tracking-tight">Full dialogue</h2>
      <ol ref={list} aria-labelledby="dialogue-heading" tabIndex={0}
        className="max-h-[52svh] space-y-1 overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-2 focus-visible:outline-amber-600">
        {turns.map((cue, i) => {
          const isActive = i === active;
          const mine = i % 2 === role;
          let text: React.ReactNode = cue.text;
          if (isActive && playback && playback.unit !== null) {
            const { tokens } = playback.words;
            const indices = tokens.flatMap((word, index) => word.unit === playback.unit ? [index] : []);
            text = highlightedText(cue.text, tokens, new Set(indices), "rounded bg-amber-300 text-slate-950 underline");
          } else if (matches[i]?.length) {
            text = highlightedText(cue.text, scriptWords(cue.text, language), new Set(matches[i]),
              "rounded bg-emerald-100 font-semibold text-emerald-800 underline decoration-emerald-500 underline-offset-2");
          }
          return (
            <li key={cue.startMs} ref={isActive ? current : undefined} aria-current={isActive ? "step" : undefined}
              className={`rounded-xl border-l-4 px-4 py-3 ${isActive ? "border-amber-500 bg-amber-50" : "border-transparent"}`}>
              <span className={`text-xs font-bold ${isActive ? "text-amber-900" : "text-slate-500"}`}>
                {i + 1} · Speaker {i % 2 === 0 ? "A" : "B"}{mine ? " · You" : ""}{isActive ? " · Current line" : ""}
              </span>
              <p lang={language} dir="auto" className={`mt-1 whitespace-pre-wrap wrap-anywhere leading-relaxed ${isActive ? "text-xl font-semibold" : "text-base text-slate-700"}`}>{text}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
