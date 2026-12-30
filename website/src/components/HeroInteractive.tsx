'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Copy, Cpu, Globe, Layers, Smartphone, Terminal } from 'lucide-react';
import { HeroShowcase } from '@/components/HeroShowcase';
import { HeroBackdrop } from '@/components/HeroBackdrop';

const PLATFORMS = [
  { label: 'Web', icon: Globe },
  { label: 'iOS & Android', icon: Smartphone },
  { label: 'Flutter', icon: Layers },
  { label: 'React', icon: Cpu },
  { label: 'Rust CLI', icon: Terminal },
];

export function HeroInteractive() {
  const [copied, setCopied] = useState(false);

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
    <section className="relative overflow-hidden bg-black">
      {/* Full-Bleed Animated Canvas Backdrop */}
      <HeroBackdrop />
      <div className="pointer-events-none absolute inset-0 dot-grid opacity-45" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.55) 60%, #000000 100%)',
        }}
      />

      <div className="rn-col relative z-10 pb-14 pt-8 sm:pt-12 lg:pb-20 lg:pt-16">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Column (~60%) */}
          <div className="lg:col-span-7">
            <div className="font-eyebrow text-[11px] font-medium uppercase tracking-[0.08em] text-[#aaaaaa]">
              AGENT SPEED · ARTIST CONTROL · MIT
            </div>

            <h1 className="mt-4 font-display text-[32px] font-black uppercase leading-[1.03] tracking-[-0.03em] text-white sm:text-[44px] lg:text-[52px]">
              BUILD GAMES, APPS, AND{' '}
              <span className="bg-gradient-to-r from-[#3084FF] via-[#19F2FF] to-white bg-clip-text text-transparent">
                INTERACTIVE UI
              </span>
            </h1>

            <p className="mt-4 max-w-xl font-sans text-[15px] leading-[1.6] text-white/75 sm:text-[16px]">
              Open-source, watermark-free vector &amp; state machine runtime. Design visually in Studio, script in{' '}
              <code className="font-mono text-[#19F2FF]">RMXScript</code>, and ship everywhere in one{' '}
              <code className="font-mono text-white">.rmxb</code> file.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/studio" className="rn-btn-primary">
                START BUILDING FREE
              </Link>
              <Link href="/script" className="rn-btn-ghost">
                TRY RMXSCRIPT
              </Link>
            </div>

            <button
              type="button"
              onClick={copyPrompt}
              className="mt-4 inline-flex items-center gap-2 font-mono text-[11px] text-white/60 underline decoration-white/20 underline-offset-4 transition hover:text-white"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#71ff19]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Starter prompt copied' : 'Have a coding agent? Copy starter prompt'}
            </button>

            <div className="mt-7 border-t border-white/10 pt-4">
              <div className="font-eyebrow text-[10px] uppercase tracking-[0.1em] text-white/45">
                RUNS NATIVELY ON ALL MAJOR PLATFORMS
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {PLATFORMS.map(({ label, icon: Icon }) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-white/75 backdrop-blur-sm"
                  >
                    <Icon className="h-3 w-3 text-[#3084FF]" />
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column (~40%): Elevated Interactive Mascot & App UI Showcase */}
          <div className="min-w-0 lg:col-span-5">
            <HeroShowcase />
          </div>
        </div>
      </div>
    </section>
  );
}
