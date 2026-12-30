'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { RmxPlayer } from '@/components/RmxPlayer';
import { RMX_PRESETS } from '@/lib/presets';

const PLATFORMS = ['WEB', 'APPLE', 'ANDROID', 'WINDOWS', 'LINUX', 'FLUTTER', 'REACT', 'RUST CLI'];

export function HeroInteractive() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [mood, setMood] = useState(0.5);
  const [pressCount, setPressCount] = useState(0);
  const preset = RMX_PRESETS[activeIdx];

  const starterPrompt = 'Build an interactive RMX mascot with idle breathing, tap hop, and eye tracking.';

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(starterPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <section className="relative min-h-[760px] overflow-hidden bg-black">
      {/* Upper Live Interactive Backdrop */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] dot-grid opacity-70" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(circle_at_68%_32%,rgba(48,132,255,0.22),transparent_50%)]" />
      <div className="hero-scrim pointer-events-none absolute inset-x-0 top-0 h-[560px]" />

      <div className="rn-col relative z-10 flex min-h-[760px] flex-col justify-end pb-16 pt-20">
        <div className="grid items-end gap-12 lg:grid-cols-12">
          {/* Left Column (~60%) */}
          <div className="border-t border-white/15 pt-6 lg:col-span-7">
            <div className="font-eyebrow text-[12px] font-medium uppercase tracking-[0.06em] text-[#aaaaaa]">
              AGENT SPEED. ARTIST CONTROL.
            </div>
            <h1 className="mt-4 font-display text-[36px] font-black uppercase leading-[1.02] tracking-[-0.03em] text-white sm:text-[48px]">
              BUILD GAMES, APPS, AND INTERACTIVE UI
            </h1>
            <p className="mt-5 max-w-xl font-sans text-[16px] leading-[1.6] text-white/75">
              RMX is an open-source, watermark-free interactive vector &amp; state machine runtime. Design visually in Studio, compile with the Rust CLI, and ship everywhere in one <code className="font-mono text-white">.rmxb</code> file.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/studio" className="rn-btn-primary">
                START BUILDING FREE
              </Link>
              <button
                type="button"
                onClick={copyPrompt}
                className="inline-flex items-center gap-2 font-mono text-[12px] text-white/70 underline decoration-white/25 underline-offset-4 transition hover:text-white"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#71ff19]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Starter prompt copied' : 'Have a coding agent? Copy starter prompt'}
              </button>
            </div>

            <div className="mt-10 border-t border-white/12 pt-5">
              <div className="font-eyebrow text-[11px] uppercase tracking-[0.08em] text-white/45">
                RUNS NATIVELY ON ALL MAJOR PLATFORMS
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px] font-medium tracking-[0.1em] text-white/60">
                {PLATFORMS.map((p) => (
                  <span key={p}>{p}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column (~40%): Interactive Showcase Switcher */}
          <div className="lg:col-span-5">
            <div className="rounded-[6px] border border-white/10 bg-white/[0.025] p-4 backdrop-blur-md">
              <div className="flex items-center justify-center rounded-[4px] border border-white/[0.06] bg-black/80 dot-grid p-4">
                <RmxPlayer
                  scene={preset.scene}
                  width={260}
                  height={260}
                  inputs={preset.id === 'mood' ? { mood } : {}}
                  triggers={preset.id === 'keycap' ? { onPress: pressCount } : {}}
                  className="h-auto w-full max-w-[260px] cursor-pointer"
                />
              </div>

              {/* Segmented Indicator */}
              <div className="mt-4 flex gap-1.5">
                {RMX_PRESETS.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`h-1 flex-1 rounded-full transition ${
                      idx === activeIdx ? 'bg-white' : 'bg-white/15 hover:bg-white/35'
                    }`}
                    aria-label={`Preview ${p.title}`}
                  />
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-white/50">
                <span>
                  0{activeIdx + 1} / 0{RMX_PRESETS.length} · NOW PLAYING
                </span>
                <span className="text-[#71ff19]">60 FPS</span>
              </div>
              <div className="mt-1 font-display text-[15px] font-bold uppercase tracking-wide text-white">
                {preset.title}
              </div>
              <p className="mt-1 text-[13px] text-white/60">{preset.description}</p>

              <div className="mt-4 flex items-center justify-between gap-2">
                <Link href={`/studio?preset=${preset.id}`} className="rn-btn-ghost">
                  PLAY IT LIVE <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {preset.id === 'keycap' && (
                  <button
                    type="button"
                    onClick={() => setPressCount((c) => c + 1)}
                    className="rn-btn-nav px-3 py-2"
                  >
                    FIRE TRIGGER
                  </button>
                )}
                {preset.id === 'mood' && (
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={mood}
                    onChange={(e) => setMood(Number(e.target.value))}
                    className="w-28 accent-white"
                    aria-label="Mood blend input"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
