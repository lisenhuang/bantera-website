import { createHash } from "node:crypto";
import type { BanteraPublicAudio } from "./bantera-api.ts";
import { dialogueTurns, groupSpeakerTurns, type Turn } from "./role-play.ts";

type Lesson = Pick<BanteraPublicAudio, "id" | "dialogueLines" | "transcriptCues">;

// This recording's two subtitle tracks both split the speakers into sentences.
// Boundaries checked against the published audio. Only use them for this cue revision.
const repairLesson = {
  id: "af372747-2d8d-4fb9-aa0a-fcd95c04e513",
  digest: "c43927815b573391a4e72c5d6ffb7539bf5c87f4417aa18b6227a12323e029e5",
  startsMs: [0, 8150, 17950, 28150, 37950, 47350, 59350, 69550, 78350, 89250,
    101150, 108650, 121750, 130050, 138850, 149350, 161550, 170250, 182450, 190550,
    202150, 211450, 222650, 230850],
};

function scriptTurns(cues: Turn[], lines: string[]): Turn[] | null {
  // Accept original lines only when every cue maps to a whole line in order.
  const compact = (text: string) => text.normalize("NFKC").replace(/\s/gu, "");
  const turns: Turn[] = [];
  let index = 0;
  for (const text of lines) {
    const line = compact(text);
    let spoken = "";
    const first = cues[index];
    if (!first || !line) return null;
    while (index < cues.length && spoken.length < line.length) {
      spoken += compact(cues[index++].text);
      if (!line.startsWith(spoken)) return null;
    }
    if (spoken !== line) return null;
    turns.push({ text, startMs: first.startMs, endMs: cues[index - 1].endMs });
  }
  return index === cues.length ? turns : null;
}

// Speaker A is the first voice, even when the script opens with Speaker 2.
// Only alternate roles after collapsing all fragments of each speaking turn.
function speakerStarts(track: Lesson["transcriptCues"]) {
  const starts = new Set<number>();
  const hasTurnIds = track.some(cue => cue.text.trim() && cue.turnId != null);
  let previous: number | undefined;
  for (const { text, speakerId, turnId, startMs } of track) {
    if (!text.trim()) continue;
    if (speakerId !== 1 && speakerId !== 2) return null;
    if (speakerId !== previous) starts.add(startMs);
    if (hasTurnIds && turnId !== starts.size) return null;
    previous = speakerId;
  }
  return starts.size >= 2 ? starts : null;
}

export function rolePlayLesson(audio: Lesson) {
  const cues = dialogueTurns(audio.transcriptCues);
  const starts = speakerStarts(audio.transcriptCues);
  if (starts) return { turns: groupSpeakerTurns(cues, starts), adjustable: false };
  if (audio.id === repairLesson.id) {
    const track = audio.transcriptCues.map(c => [c.startMs, c.endMs, c.text]);
    if (createHash("sha256").update(JSON.stringify(track)).digest("hex") === repairLesson.digest) {
      return { turns: groupSpeakerTurns(cues, new Set(repairLesson.startsMs)), adjustable: false };
    }
  }
  const lines = audio.dialogueLines?.filter(line => line.trim());
  if (lines?.length && lines.length < cues.length) {
    const turns = scriptTurns(cues, lines);
    if (turns) return { turns: turns.length >= 2 ? turns : [], adjustable: false };
  }
  return { turns: cues, adjustable: true };
}
