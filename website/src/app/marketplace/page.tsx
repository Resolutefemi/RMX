'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

const ITEMS = [
  { id: 'wave', title: 'Renance Wave Mascot', category: 'Mascot', img: '/mascots/wave.webp', desc: 'Friendly greeting rig with idle breathe and tap bounce.', href: '/mascot', blend: false },
  { id: 'keyframe-3d', title: '3D Keyframe Switch', category: 'UI', img: '/mascots/rmx-keyframe-button.jpg', desc: 'Tactile brushed-aluminum macro switch with glowing #3084FF diamond.', href: '/studio', blend: true },
  { id: 'excited', title: 'Celebration Jump Rig', category: 'Mascot', img: '/mascots/excited-jump.webp', desc: 'Quiz win reaction with spring hop and sparkle timing.', href: '/mascot', blend: false },
  { id: 'flame', title: 'Daily Streak Flame', category: 'Interactive', img: '/mascots/flame.webp', desc: 'High-energy streak companion built for learning apps.', href: '/mascot', blend: false },
  { id: 'thinking', title: 'Quiz Thinking Pose', category: 'Mascot', img: '/mascots/thinking.webp', desc: 'AI tutor thinking state with gentle sway motion.', href: '/mascot', blend: false },
  { id: 'confused', title: 'Hint / Retry Pose', category: 'Mascot', img: '/mascots/confused.webp', desc: 'Soft wobble reaction for wrong answers and empty states.', href: '/mascot', blend: false },
  { id: 'stopwatch', title: 'CBT Countdown Timer', category: 'UI', img: '/mascots/stopwatch.webp', desc: 'Timed mock exam companion with urgency pulse.', href: '/mascot', blend: false },
  { id: 'freeze', title: 'Streak Freeze Shield', category: 'Interactive', img: '/mascots/freeze.webp', desc: 'Playful streak-protection badge for retention flows.', href: '/mascot', blend: false },
];

const CATEGORIES = ['All', 'Mascot', 'UI', 'Interactive'] as const;

export default function MarketplacePage() {
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>('All');
  const filtered = cat === 'All' ? ITEMS : ITEMS.filter((p) => p.category === cat);

  return (
    <div className="bg-black py-16">
      <div className="rn-col">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-eyebrow text-[12px] font-medium uppercase tracking-[0.06em] text-[#aaaaaa]">
              RMX REALM
            </div>
            <h1 className="mt-2 font-display text-[32px] font-black uppercase tracking-tight text-white sm:text-[42px]">
              REAL MASCOTS &amp; 3D OBJECTS
            </h1>
            <p className="mt-2 text-sm text-white/60">
              Open interactive mascot rigs and 3D objects. Preview live, customize in Mascot Lab, or open in Studio.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`rounded-[4px] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] transition ${
                  cat === c
                    ? 'bg-white text-black font-semibold'
                    : 'border border-white/12 bg-[#0e0e0e] text-white/70 hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((p) => (
            <div key={p.id} className="flex flex-col rounded-[6px] border border-white/10 bg-[#0a0a0a] p-4 transition hover:border-white/25">
              <div className="flex aspect-square items-center justify-center overflow-hidden rounded-[4px] bg-[radial-gradient(circle_at_50%_40%,rgba(48,132,255,0.16),#000000_72%)] p-4">
                <img
                  src={p.img}
                  alt={p.title}
                  className={`h-36 w-36 object-contain ${
                    p.blend ? 'rounded-[12px] mix-blend-lighten' : 'drop-shadow-[0_12px_22px_rgba(0,0,0,0.65)]'
                  }`}
                />
              </div>
              <div className="mt-4 flex items-center justify-between gap-2">
                <h2 className="font-sans text-[13px] font-semibold text-white">{p.title}</h2>
                <span className="rounded-[3px] bg-white/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-white/75">
                  {p.category}
                </span>
              </div>
              <p className="mt-1.5 flex-1 text-xs text-white/55">{p.desc}</p>
              <Link
                href={p.href}
                className="rn-btn-ghost mt-4 w-full py-2 text-[11px]"
              >
                OPEN LIVE <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
