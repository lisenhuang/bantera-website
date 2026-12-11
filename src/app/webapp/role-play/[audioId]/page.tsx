import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { audioTitle, getPublicAudio } from "@/lib/bantera-api";
import { recognitionLanguage } from "@/lib/role-play";
import { rolePlayLesson } from "@/lib/role-play-lesson";
import { RolePlayer } from "./role-player";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Dialogue role-play | Bantera",
  robots: { index: false },
};

export default async function RolePlayPage({ params }: { params: Promise<{ audioId: string }> }) {
  const { audioId } = await params;
  const audio = await getPublicAudio(audioId);
  if (!audio) notFound();
  const { turns, adjustable } = rolePlayLesson(audio);
  return (
    <main className="min-h-screen bg-linear-to-b from-orange-50 via-white to-slate-50 text-slate-950">
      <div className="mx-auto max-w-xl px-4 py-5 sm:py-10">
        <div className="mb-5 flex items-center justify-between gap-3 text-sm font-bold">
          <Link className="rounded-full border border-slate-200 bg-white px-4 py-2 hover:border-amber-400"
            href={`/webapp/shadowing/${audio.id}`}>← Shadowing</Link>
          <span className="text-slate-600">{audio.transcriptLanguage}</span>
        </div>
        <h1 className="mb-5 text-xl font-black tracking-tight">{audioTitle(audio.originalFileName)}</h1>
        {turns.length ? (
          <RolePlayer key={audio.id} sourceTurns={turns} adjustable={adjustable} wordTiming={audio.wordTiming} language={recognitionLanguage(audio.transcriptLanguageCode)}
            src={`/api/public-audio/${audio.id}/file`} />
        ) : <p>Role-play needs two or more timed lines. You can still practise with Shadowing.</p>}
      </div>
    </main>
  );
}
