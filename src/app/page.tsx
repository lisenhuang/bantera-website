import type { Metadata } from 'next';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { JsonLd } from '@/components/json-ld';
import { GooglePlayIcon } from '@/components/google-play-icon';
import { AppTourPlayer } from '@/components/app-tour-player';
import { LANGUAGE_GUIDES } from '@/lib/language-guides';
import { DOWNLOAD_URL, GOOGLE_PLAY_URL } from '@/lib/site-content';
import { GITHUB_REPOSITORIES_URL } from './github/github-link';
import styles from './home.module.css';
import { PRODUCT_FEATURES } from '@/lib/product-features';

export const metadata: Metadata = {
  title: 'Bantera | Speaking & Listening Practice in 30+ Languages',
  description:
    'Practise speaking and listening with Bantera AI, short conversations, pronunciation guides and A0–C2 progress. Available for iOS and Android in 30+ languages.',
  alternates: { canonical: '/' },
};

// Schema.org app entity — what answer engines extract for "best language app"
// comparison queries. Pricing/aggregateRating intentionally omitted (not asserting
// unverified facts).
const appLd = {
  '@context': 'https://schema.org',
  '@type': 'MobileApplication',
  '@id': 'https://bantera.app/#app',
  name: 'Bantera',
  applicationCategory: 'EducationalApplication',
  applicationSubCategory: 'Language Learning',
  operatingSystem: ['iOS', 'Android'],
  url: 'https://bantera.app',
  downloadUrl: ['https://apps.apple.com/app/id6761799720', GOOGLE_PLAY_URL],
  installUrl: 'https://bantera.app/download',
  description:
    'Speaking and listening app with short conversational practice, Bantera AI, optional pronunciation guides, translation choices, saved exercises and A0–C2 app progress.',
  featureList: PRODUCT_FEATURES.map(feature => `${feature.title}: ${feature.body}`),
  inLanguage: ['en', 'zh-Hans', 'zh-Hant', 'ja', 'ko', 'de', 'es', 'fr', 'id', 'it', 'pl', 'pt', 'ru', 'th', 'tr', 'uk', 'vi'],
  author: { '@type': 'Person', name: 'Lisen Huang' },
  publisher: { '@id': 'https://bantera.app/#organization' },
};

// ── Feature data ──────────────────────────────────────────────────
const FEATURES = PRODUCT_FEATURES;

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Pick your language',
    body: 'Tell Bantera what language you speak and what you want to learn.',
    accent: 'from-orange-400 to-amber-400',
  },
  {
    step: '02',
    title: 'Listen by cue',
    body: 'Listen to the first cue of a short conversation. Replay it or slow it down when you need to.',
    accent: 'from-pink-400 to-rose-500',
  },
  {
    step: '03',
    title: 'Record & compare',
    body: 'Choose a reply, then tap or hold to say it. Read the transcription and compare your recording.',
    accent: 'from-violet-400 to-indigo-500',
  },
  {
    step: '04',
    title: 'Keep the conversation going',
    body: 'Ask Bantera AI about a word, save the exercise, or try another conversation at your level.',
    accent: 'from-teal-400 to-cyan-500',
  },
];



export default function HomePage() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 text-gray-900 dark:text-white font-sans antialiased transition-colors duration-300">
      <JsonLd data={appLd} />

      {/* ── Nav ──────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 flex items-center justify-between gap-4 px-6 md:px-12 py-4 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-gray-100 dark:border-white/10">
        <div className="flex items-center gap-2">
          <span className="text-xl font-black tracking-tight text-gray-900 dark:text-white">Bantera</span>
        </div>
        <Link href="/learn" className="text-right text-xs sm:text-sm font-semibold">Speaking & listening by language</Link>
      </nav>

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className={`${styles.hero} relative min-h-svh flex items-center justify-center bg-gradient-to-br from-gray-950 via-gray-900 to-slate-900 overflow-hidden pt-24 pb-8 sm:pt-24 sm:pb-12`}>
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-[600px] h-[600px] rounded-full bg-orange-500/10 blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-[500px] h-[500px] rounded-full bg-violet-500/10 blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full bg-teal-500/5 blur-3xl" />
          {/* Audio wave decoration */}
          <div className="absolute bottom-24 inset-x-0 flex items-end justify-center gap-1 opacity-20">
            {Array.from({ length: 48 }).map((_, i) => {
              const heights = [20, 35, 55, 40, 70, 30, 60, 45, 80, 35, 50, 25, 65, 40, 75, 30, 55, 45, 70, 25, 60, 50, 40, 80, 35, 65, 45, 55, 30, 70, 20, 50, 60, 35, 45, 75, 25, 55, 40, 65, 30, 80, 45, 35, 60, 25, 50, 40];
              return (
                <div
                  key={i}
                  className="w-1.5 rounded-full bg-orange-400"
                  style={{ height: `${heights[i % heights.length]}px` }}
                />
              );
            })}
          </div>
        </div>

        <div className="relative z-10 max-w-4xl mx-auto px-5 text-center space-y-5 sm:px-6 sm:space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/10 text-xs sm:text-sm text-gray-300">
            <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
            Audio-first language learning
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-7xl font-black tracking-tight text-white leading-[1.05]">
            Learn languages
            <br />
            <span className="bg-gradient-to-r from-orange-400 via-amber-400 to-yellow-300 bg-clip-text text-transparent">
              by actually speaking
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-xl text-gray-400 leading-relaxed">
            <span className="sm:hidden">Listen, speak and build confidence with short practice exercises and Bantera AI in 30+ languages.</span>
            <span className="hidden sm:inline">Listen to a short conversation, say your reply, and learn from what you hear.
            Explore pronunciation guides, practise with Bantera AI, and build a daily
            speaking habit in more than 30 languages.</span>
          </p>

          <div className={`${styles.heroActions} grid grid-cols-2 sm:flex sm:flex-row items-center justify-center gap-3 sm:gap-6 pt-2 sm:pt-4`}>
            <Link
              href="https://apps.apple.com/app/id6761799720"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 sm:gap-3 px-3 sm:px-8 py-4 rounded-2xl sm:rounded-full bg-white text-gray-900 font-bold text-sm sm:text-lg hover:scale-105 transition-transform shadow-[0_0_40px_rgba(255,255,255,0.3)]"
            >
              <svg viewBox="0 0 384 512" className="w-5 h-5 sm:w-6 sm:h-6 shrink-0 fill-current"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/></svg>
              <span><span className="sm:hidden">App Store</span><span className="hidden sm:inline">Download on the App Store</span></span>
            </Link>

            <a
              href={GOOGLE_PLAY_URL}
              className="inline-flex items-center justify-center gap-2 sm:gap-3 px-3 sm:px-8 py-4 rounded-2xl sm:rounded-full bg-green-600 text-white font-bold text-sm sm:text-lg hover:scale-105 transition-transform shadow-[0_0_40px_rgba(34,197,94,0.3)]"
            >
              <GooglePlayIcon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
              <span><span className="sm:hidden">Google Play</span><span className="hidden sm:inline">Get it on Google Play</span></span>
            </a>

            <div className="hidden sm:flex flex-col items-center p-2 bg-white rounded-2xl shadow-lg border border-white/20">
              <QRCodeSVG 
                value={DOWNLOAD_URL}
                title="Scan to download Bantera for iOS or Android"
                level="H"
                marginSize={4}
                size={90} 
                className="rounded-lg"
                imageSettings={{
                  src: "/icon.png",
                  x: undefined,
                  y: undefined,
                  height: 24,
                  width: 24,
                  excavate: true,
                }}
              />
            </div>
          </div>

          <a href="#app-tour" className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-gray-200 underline decoration-white/30 underline-offset-4 hover:text-orange-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-400">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-current"><path d="M8 5v14l11-7z" /></svg>
            Watch the app tour
          </a>
        </div>
      </section>

      <section id="app-tour" aria-labelledby="app-tour-heading" className="scroll-mt-20 border-t border-white/10 bg-gray-950 px-5 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl space-y-8 sm:space-y-10">
          <div className="mx-auto max-w-2xl text-center">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-orange-400">See Bantera in action</p>
            <h2 id="app-tour-heading" className="text-3xl font-black leading-tight tracking-tight text-white sm:text-5xl">
              Your next conversation<br className="hidden sm:block" /> starts here.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-gray-400 sm:text-lg">
              From short Practice exercises to AI conversations and daily goals, see how listening and speaking fit into everyday life.
            </p>
            <p className="mt-5 text-xs text-gray-500">English narration · iPhone app walkthrough</p>
          </div>
          <AppTourPlayer />
          <ul className="grid gap-6 text-sm leading-relaxed text-gray-300 sm:grid-cols-3 sm:gap-8">
            {[
              ['01', 'Listen, choose, and speak', 'Hear a short cue and say the reply that fits.'],
              ['02', 'Keep the conversation going', 'Explore Bantera AI and language exchange.'],
              ['03', 'See your progress every day', 'Follow your listening and speaking goals and celebrate each milestone.'],
            ].map(([number, title, description]) => (
              <li key={number} className="flex gap-4">
                <span className="mt-0.5 font-mono text-xs text-orange-400" aria-hidden="true">{number}</span>
                <div><p className="font-semibold text-white">{title}</p><p className="mt-1 text-gray-400">{description}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Language pills ───────────────────────────────────── */}
      <div className="bg-gray-950 border-t border-white/5 py-6 overflow-hidden">
        <div className="flex gap-3 animate-none">
          <div className="flex gap-3 max-w-5xl mx-auto flex-wrap justify-center px-6">
            {LANGUAGE_GUIDES.map((lang) => (
              <Link href={`/learn/${lang.slug}`} key={lang.slug} className="inline-flex items-center px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm text-gray-400">
                {lang.flag} {lang.name}
              </Link>
            ))}
            <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm text-gray-500 italic"><Link href="/learn">and more languages →</Link></span>
          </div>
        </div>
      </div>

      {/* ── Features grid ────────────────────────────────────── */}
      <section className="py-24 px-6 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16 space-y-4">
            <p className="text-sm font-semibold text-orange-500 tracking-widest uppercase">What you can do</p>
            <h2 className="text-4xl md:text-5xl font-black tracking-tight text-gray-900 dark:text-white">
              Everything built for speaking
            </h2>
            <p className="max-w-xl mx-auto text-lg text-gray-500 dark:text-gray-400">
              Every feature in Bantera exists so you spend more time listening, speaking, and connecting — not studying theory.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group bg-white dark:bg-gray-800 rounded-3xl p-8 border border-gray-100 dark:border-white/10 hover:border-orange-200 dark:hover:border-orange-500/40 hover:shadow-xl hover:shadow-orange-500/5 hover:-translate-y-1 transition-all duration-300"
              >
                <div className="w-14 h-14 rounded-2xl bg-orange-50 dark:bg-orange-500/10 flex items-center justify-center text-2xl mb-5 group-hover:scale-110 transition-transform duration-300">
                  {f.icon}
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3">{f.title}</h3>
                <p className="text-gray-500 dark:text-gray-400 leading-relaxed text-sm">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="bg-gray-50 px-6 pb-12 text-center dark:bg-gray-900"><Link href="/features" className="inline-flex rounded-full bg-violet-700 px-6 py-3 font-semibold text-white">Explore Bantera AI and all features →</Link><p className="mt-4 text-sm text-gray-500">Availability depends on app version, language, device and region.</p></div>

      {/* ── How it works ─────────────────────────────────────── */}
      <section className="py-24 px-6 bg-white dark:bg-gray-950">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16 space-y-4">
            <p className="text-sm font-semibold text-orange-500 tracking-widest uppercase">The learning loop</p>
            <h2 className="text-4xl md:text-5xl font-black tracking-tight text-gray-900 dark:text-white">
              How Bantera works
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {HOW_IT_WORKS.map((step) => (
              <div key={step.step} className="relative space-y-4">
                <div className={`inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br ${step.accent} text-white text-xl font-black shadow-lg`}>
                  {step.step}
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">{step.title}</h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Language exchange callout ─────────────────────────── */}
      <section className="py-24 px-6 bg-gradient-to-br from-gray-950 via-slate-900 to-indigo-950 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[400px] h-[400px] rounded-full bg-teal-500/10 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-violet-500/10 blur-3xl" />
        </div>
        <div className="relative max-w-4xl mx-auto text-center space-y-8">
          <p className="text-sm font-semibold text-teal-400 tracking-widest uppercase">Language exchange</p>
          <h2 className="text-4xl md:text-5xl font-black tracking-tight text-white">
            You teach me yours.
            <br />
            <span className="bg-gradient-to-r from-teal-400 to-cyan-300 bg-clip-text text-transparent">
              I&apos;ll teach you mine.
            </span>
          </h2>
          <p className="max-w-2xl mx-auto text-lg text-gray-400 leading-relaxed">
            Bantera matches you with people who speak your target language natively —
            and who want to learn yours. You both win. No tutor fees. No awkward lessons.
            Just two people helping each other get better through natural conversation.
          </p>

          <div className="flex flex-col sm:flex-row gap-6 items-center justify-center mt-10">
            {/* User A card */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-left w-full sm:max-w-xs space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-orange-500/20 flex items-center justify-center text-lg">🧑</div>
                <div>
                  <p className="text-white font-semibold text-sm">Jamie</p>
                  <p className="text-gray-500 text-xs">Native English · Learning Mandarin</p>
                </div>
              </div>
              <div className="flex gap-2">
                <span className="px-2.5 py-1 rounded-full bg-orange-500/20 text-orange-300 text-xs font-medium">🇺🇸 English</span>
                <span className="px-2.5 py-1 rounded-full bg-white/5 text-gray-400 text-xs font-medium">🇨🇳 Learning</span>
              </div>
            </div>

            {/* Match arrow */}
            <div className="text-3xl text-teal-400 rotate-90 sm:rotate-0">⇄</div>

            {/* User B card */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-left w-full sm:max-w-xs space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-teal-500/20 flex items-center justify-center text-lg">👩</div>
                <div>
                  <p className="text-white font-semibold text-sm">Lin</p>
                  <p className="text-gray-500 text-xs">Native Mandarin · Learning English</p>
                </div>
              </div>
              <div className="flex gap-2">
                <span className="px-2.5 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-medium">🇨🇳 Mandarin</span>
                <span className="px-2.5 py-1 rounded-full bg-white/5 text-gray-400 text-xs font-medium">🇺🇸 Learning</span>
              </div>
            </div>
          </div>

          <p className="text-gray-500 text-sm">Bantera suggests you may be a perfect match ✓</p>
        </div>
      </section>

      {/* ── Audio social section ──────────────────────────────── */}
      <section className="py-24 px-6 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div className="space-y-6">
              <p className="text-sm font-semibold text-orange-500 tracking-widest uppercase">Community</p>
              <h2 className="text-4xl font-black tracking-tight text-gray-900 dark:text-white">
                Talk.
                <br />
                Don&apos;t type.
              </h2>
              <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                In Bantera, messages are always voice. Private chats, group conversations, and comments on content — all audio. Because the whole point is to practise speaking, not typing.
              </p>
              <ul className="space-y-3">
                {[
                  '🎙️ Send voice messages in private chats',
                  '👥 Join group conversations by audio',
                  '💬 Leave voice comments on public content',
                  '📄 Read transcripts without playing every clip',
                  '🌐 Translate any audio message instantly',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-gray-600 dark:text-gray-400">
                    <span className="shrink-0 mt-0.5">{item.slice(0, 2)}</span>
                    <span>{item.slice(3)}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Visual: chat bubbles */}
            <div className="relative">
              <div className="bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-white/10 shadow-xl p-6 space-y-4 max-w-xs mx-auto">
                <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-white/10">
                  <div className="w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-500/20 flex items-center justify-center text-sm">👩</div>
                  <div>
                    <p className="text-xs font-semibold text-gray-900 dark:text-white">Lin</p>
                    <p className="text-[10px] text-gray-400">Exchange partner · Mandarin</p>
                  </div>
                </div>
                {[
                  { from: 'them', wave: '▁▃▅▇▅▃▁▃▅▃▁', time: '0:04', transcript: 'How was your weekend?' },
                  { from: 'me',   wave: '▁▄▇▅▃▁▃▅▇▄▁', time: '0:06', transcript: 'Really good! We went to the market.' },
                  { from: 'them', wave: '▁▂▄▆▄▂▁▃▅▃▁', time: '0:03', transcript: 'Oh nice! Which one?' },
                ].map((msg, i) => (
                  <div key={i} className={`flex ${msg.from === 'me' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-2xl px-3 py-2.5 space-y-1.5 ${
                      msg.from === 'me'
                        ? 'bg-orange-500 rounded-tr-sm'
                        : 'bg-gray-100 dark:bg-gray-700 rounded-tl-sm'
                    }`}>
                      <div className={`flex items-center gap-2 ${msg.from === 'me' ? 'text-orange-100' : 'text-gray-400 dark:text-gray-300'}`}>
                        <span className="text-[10px] tracking-widest">{msg.wave}</span>
                        <span className="text-[10px] shrink-0">{msg.time}</span>
                      </div>
                      <p className={`text-[11px] ${msg.from === 'me' ? 'text-orange-50' : 'text-gray-500 dark:text-gray-300'}`}>
                        &ldquo;{msg.transcript}&rdquo;
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-violet-50 px-6 py-16 text-center dark:bg-violet-950/30"><h2 className="text-3xl font-bold">Start with a question</h2><p className="mx-auto mt-4 max-w-2xl leading-8 text-gray-600 dark:text-gray-300">Can I practise speaking on my own? How do pronunciation guides work? Can I translate Cantonese into Mandarin? Find clear answers and a practice routine for your language.</p><div className="mt-6 flex flex-wrap justify-center gap-6 font-semibold"><Link href="/faq" className="underline">Common questions</Link><Link href="/learn" className="underline">Learning guides</Link><Link href="/about/en" className="underline">Read in your language</Link></div></section>

      {/* ── Final CTA ─────────────────────────────────────────── */}
      <section className="py-28 px-6 bg-white dark:bg-gray-950 text-center flex flex-col items-center">
        <div className="max-w-2xl mx-auto space-y-8 mb-8">
          <h2 className="text-4xl md:text-5xl font-black tracking-tight text-gray-900 dark:text-white">
            Ready to actually
            <br />
            <span className="bg-gradient-to-r from-orange-500 to-amber-400 bg-clip-text text-transparent">start speaking?</span>
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-lg">
            Download Bantera today.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mt-4">
          <Link
            href="https://apps.apple.com/app/id6761799720"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-3 px-8 py-4 rounded-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-bold text-lg hover:scale-105 transition-transform shadow-xl"
          >
            <svg viewBox="0 0 384 512" className="w-6 h-6 fill-current"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/></svg>
            Download on the App Store
          </Link>

          <a
            href={GOOGLE_PLAY_URL}
            className="inline-flex items-center justify-center gap-3 px-8 py-4 rounded-full bg-green-600 text-white font-bold text-lg hover:scale-105 transition-transform shadow-xl"
          >
            <GooglePlayIcon className="w-6 h-6" />
            Get it on Google Play
          </a>
          <div className="flex flex-col items-center p-3 bg-white rounded-2xl shadow-sm border border-gray-100">
            <QRCodeSVG 
              value={DOWNLOAD_URL}
              title="Scan to download Bantera for iOS or Android"
              level="H"
              marginSize={4}
              size={100} 
              className="rounded-lg"
              imageSettings={{
                src: "/icon.png",
                x: undefined,
                y: undefined,
                height: 24,
                width: 24,
                excavate: true,
              }}
            />
            <span className="text-xs font-semibold text-gray-400 mt-2">Scan to download</span>
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer className="py-10 px-6 bg-gray-950 border-t border-white/5 text-center space-y-4">
        <p className="text-gray-600 text-sm">
          <span className="font-bold text-gray-400">Bantera</span> · Audio-first language learning · Available on iOS &amp; Android
        </p>
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
          <Link
            href="https://x.com/BanteraApp"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow Bantera on X"
            className="inline-flex items-center gap-2 text-gray-500 hover:text-orange-400 transition-colors"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-4 w-4 fill-current"
            >
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.656l-5.214-6.817-5.964 6.817H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            <span>X</span>
          </Link>
          <a
            href={GITHUB_REPOSITORIES_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Bantera repositories on GitHub"
            className="text-gray-500 hover:text-orange-400 transition-colors"
          >
            GitHub
          </a>
          <Link
            href="/faq"
            className="text-gray-500 hover:text-orange-400 transition-colors"
          >
            FAQ
          </Link>
          <Link
            href="/privacy"
            className="text-gray-500 hover:text-orange-400 transition-colors"
          >
            Privacy Policy
          </Link>
          <Link
            href="/support"
            className="text-gray-500 hover:text-orange-400 transition-colors"
          >
            Support
          </Link>
        </nav>
      </footer>
    </div>
  );
}
