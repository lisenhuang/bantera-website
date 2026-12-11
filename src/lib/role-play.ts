import type { BanteraTranscriptCue } from "./bantera-api.ts";

export type Turn = Pick<BanteraTranscriptCue, "text" | "startMs" | "endMs">;

// The public API gives us alternating long dialogue turns without character IDs.
// Never alternate the short cues: several can belong to one speaker.
export function dialogueTurns(cues: BanteraTranscriptCue[]): Turn[] {
  const turns = cues.filter(c => c.text.trim()).map(({ text, startMs, endMs }) => ({ text, startMs, endMs }));
  if (turns.length < 2 || turns.some((turn, i) =>
    !Number.isFinite(turn.startMs) || !Number.isFinite(turn.endMs) ||
    turn.startMs < 0 || turn.endMs <= turn.startMs ||
    (i > 0 && turn.startMs <= turns[i - 1].startMs))) return [];
  return turns.map((turn, i) => ({
    ...turn, endMs: Math.min(turn.endMs, turns[i + 1]?.startMs ?? Infinity),
  }));
}

export function recognitionLanguage(code: string) {
  try {
    return Intl.getCanonicalLocales(code.trim().replaceAll("_", "-"))[0] || "en";
  } catch {
    return "en";
  }
}

export function lineTokens(text: string, language: string) {
  let phrase = text.normalize("NFKC").toLocaleLowerCase(language).replace(/[’ʼ]/gu, "'");
  if (/^en(?:-|$)/i.test(language)) {
    phrase = phrase.replace(/\bi'm\b/g, "i am")
      .replace(/\b(you|we|they)'re\b/g, "$1 are")
      .replace(/\b(i|you|we|they)'ve\b/g, "$1 have")
      .replace(/\b(i|you|we|they|he|she|it)'ll\b/g, "$1 will")
      .replace(/\b(can't|cannot)\b/g, "can not")
      .replace(/\bwon't\b/g, "will not")
      .replace(/n't\b/g, " not");
  }
  const clean = phrase.replace(/'/gu, "").replace(/\p{Script=Latin}\p{M}*/gu,
      letter => letter.normalize("NFD").replace(/\p{M}/gu, ""));
  // A recogniser can insert or remove spaces inside the same CJK phrase.
  if (/\p{Script=Thai}|\p{Script=Khmer}|\p{Script=Lao}|\p{Script=Myanmar}/u.test(clean)
    && typeof Intl.Segmenter === "function") {
    return Array.from(new Intl.Segmenter(language, { granularity: "word" }).segment(clean))
      .filter(part => part.isWordLike).map(part => part.segment);
  }
  return clean.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|(?:(?![\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])[\p{L}\p{M}\p{N}])+/gu) ?? [];
}

// Ordered coverage tolerates restarts, filler words and duplicated phrases.
// Anchor completion at the last word so a long pause at 75% never cues a reply.
export function lineMatch(expected: string[], heard: string[]) {
  const n = expected.length;
  if (!n) return { progress: 0, ready: false };
  const scores = new Uint32Array(n + 1);
  let ending = 0;
  const recent = heard.slice(-Math.max(12, n * 2));
  for (const [i, word] of recent.entries()) {
    let diagonal = 0;
    for (let j = 1; j <= n; j++) {
      const old = scores[j];
      if (word === expected[j - 1]) {
        scores[j] = diagonal + 1;
        if (j === n && i === recent.length - 1) ending = scores[j];
      } else scores[j] = Math.max(scores[j], scores[j - 1]);
      diagonal = old;
    }
  }
  // If the same score fits a prefix, the final word may be a repeat of
  // one earlier in the line ("very, very"). Wait for the second occurrence.
  const ready = ending >= Math.ceil(n * 0.75) && ending > scores[n - 1];
  return { progress: ready ? 1 : Math.min(scores[n] / n, 0.95), ready };
}
