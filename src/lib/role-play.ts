import type { BanteraTranscriptCue } from "./bantera-api.ts";

export type Turn = Pick<BanteraTranscriptCue, "text" | "startMs" | "endMs">;

// Use the main subtitle track for timing. A cue can be just part of a speaker turn.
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

export function groupSpeakerTurns(cues: Turn[], starts: ReadonlySet<number>): Turn[] {
  const turns: Turn[] = [];
  for (const cue of cues) {
    const last = turns.at(-1);
    if (!last || starts.has(cue.startMs)) {
      turns.push({ ...cue });
    } else {
      last.text += "\n" + cue.text;
      last.endMs = cue.endMs;
    }
  }
  return turns;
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

// Keep display offsets so a recognition result can mark the original spelling.
export function scriptWords(text: string, language: string) {
  const segments = typeof Intl.Segmenter === "function"
    ? Array.from(new Intl.Segmenter(language, { granularity: "word" }).segment(text))
        .filter(part => part.isWordLike)
    : Array.from(text.matchAll(/[\p{L}\p{M}\p{N}]+(?:['’ʼ][\p{L}\p{M}\p{N}]+)*/gu),
        match => ({ segment: match[0], index: match.index }));
  return segments.map(({ segment, index }) => ({
    start: index, end: index + segment.length, tokens: lineTokens(segment, language),
  })).filter(word => word.tokens.length);
}

// Align whole display words in order. An expanded contraction still earns one
// highlight, and skipped or repeated words cannot earn credit for another slot.
export function lineMatch(expected: ReturnType<typeof scriptWords>, heard: string[]) {
  const recent = heard.slice(-Math.max(12, expected.reduce((n, w) => n + w.tokens.length, 0) * 2));
  const width = recent.length + 1;
  let previous = new Uint32Array(width);
  let current = new Uint32Array(width);
  const moves = new Uint8Array(expected.length * width);
  for (let i = 0; i < expected.length; i++) {
    const tokens = expected[i].tokens;
    for (let j = 1; j < width; j++) {
      const start = j - tokens.length;
      const matched = start >= 0 && tokens.every((t, k) => t === recent[start + k])
        ? previous[start] + 1 : 0;
      if (matched > previous[j] && matched > current[j - 1]) {
        current[j] = matched;
        moves[i * width + j] = 2;
      } else if (current[j - 1] > previous[j]) {
        current[j] = current[j - 1];
        moves[i * width + j] = 1;
      } else {
        current[j] = previous[j];
      }
    }
    [previous, current] = [current, previous];
  }
  const matchedWords: number[] = [];
  let j = recent.length;
  for (let i = expected.length - 1; i >= 0 && j > 0;) {
    const move = moves[i * width + j];
    if (move === 1) { j--; continue; }
    if (move === 2) {
      matchedWords.push(i);
      j -= expected[i].tokens.length;
    }
    i--;
  }
  matchedWords.reverse();
  const progress = expected.length ? matchedWords.length / expected.length : 0;
  return { matchedWords, progress, ready: progress >= 0.8 };
}
