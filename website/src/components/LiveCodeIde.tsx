'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { compileRmxScript, RMXSCRIPT_SAMPLES } from '@/lib/rmxscript';

const TABS = [
  { id: 'orbit', file: 'bounce.rmxs', img: '/mascots/excited-jump.webp', label: 'Mascot Hop' },
  { id: 'tracker', file: 'switch3d.rmxs', img: '/mascots/rmx-keyframe-button.jpg', label: '3D Keyframe Switch' },
  { id: 'flame', file: 'streak.rmxs', img: '/mascots/flame.webp', label: 'Streak Flame' },
] as const;

export function LiveCodeIde() {
  const [tab, setTab] = useState<'orbit' | 'tracker' | 'flame'>('orbit');
  const [viewMode, setViewMode] = useState<'script' | 'json'>('script');
  const [hopping, setHopping] = useState(false);

  const active = TABS.find((t) => t.id === tab) ?? TABS[0];
  const source = RMXSCRIPT_SAMPLES[tab].code;
  const compiled = useMemo(() => compileRmxScript(source), [source]);

  const fireTap = () => {
    setHopping(true);
    setTimeout(() => setHopping(false), 380);
  };

  return (
    <div className="w-full min-w-0 max-w-full overflow-hidden rounded-[8px] border border-white/12 bg-[#0a0a0a]">
      {/* Window Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#121212] px-3 py-2">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-[3px] px-2.5 py-1 font-mono text-[11px] transition ${
                tab === t.id
                  ? 'bg-white text-black font-semibold'
                  : 'text-white/60 hover:bg-white/5 hover:text-white'
              }`}
            >
              {t.file}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-[3px] border border-white/10 bg-black p-0.5 font-mono text-[10px]">
            <button
              type="button"
              onClick={() => setViewMode('script')}
              className={`rounded-[2px] px-2 py-0.5 ${
                viewMode === 'script' ? 'bg-white/15 text-white' : 'text-white/45'
              }`}
            >
              .RMXS
            </button>
            <button
              type="button"
              onClick={() => setViewMode('json')}
              className={`rounded-[2px] px-2 py-0.5 ${
                viewMode === 'json' ? 'bg-white/15 text-white' : 'text-white/45'
              }`}
            >
              .JSON
            </button>
          </div>
          <span
            suppressHydrationWarning
            className="hidden font-mono text-[10px] uppercase tracking-[0.08em] text-[#71ff19] sm:inline"
          >
            {compiled.ok ? `● ${compiled.compileMs}ms` : '● ERR'}
          </span>
        </div>
      </div>

      {/* Split Pane */}
      <div className="grid min-w-0 lg:grid-cols-2">
        <pre className="min-w-0 max-h-[340px] overflow-auto border-b border-white/10 bg-[#080808] p-4 font-mono text-[11.5px] leading-relaxed text-[#b9ddff] lg:border-b-0 lg:border-r">
          {viewMode === 'script'
            ? source.trim()
            : compiled.scene
              ? JSON.stringify(compiled.scene, null, 2)
              : ''}
        </pre>
        <div className="flex min-w-0 flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_40%,rgba(48,132,255,0.2),#090c14_70%)] dot-grid p-6">
          <div
            onClick={fireTap}
            className={`relative flex h-44 w-44 cursor-pointer items-center justify-center transition-transform duration-300 ease-out ${
              hopping ? '-translate-y-4 scale-110' : ''
            }`}
          >
            <div className="pointer-events-none absolute inset-4 rounded-full bg-[#3084FF]/25 blur-2xl" />
            <img
              src={active.img}
              alt={active.label}
              className="relative z-10 h-40 w-40 object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)]"
            />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={fireTap}
              className="rn-btn-nav px-3 py-1.5 text-[10px]"
            >
              FIRE TAP
            </button>
            <Link href="/script" className="rn-btn-ghost py-1.5 text-[10px]">
              OPEN FULL IDE →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
