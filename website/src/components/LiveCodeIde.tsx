'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { RmxPlayer } from '@/components/RmxPlayer';
import { compileRmxScript, RMXSCRIPT_SAMPLES } from '@/lib/rmxscript';

const TABS = [
  { id: 'orbit', file: 'bounce.rmxs' },
  { id: 'tracker', file: 'tracker.rmxs' },
  { id: 'flame', file: 'streak.rmxs' },
] as const;

export function LiveCodeIde() {
  const [tab, setTab] = useState<'orbit' | 'tracker' | 'flame'>('orbit');
  const [viewMode, setViewMode] = useState<'script' | 'json'>('script');
  const [tapCount, setTapCount] = useState(0);

  const source = RMXSCRIPT_SAMPLES[tab].code;
  const compiled = useMemo(() => compileRmxScript(source), [source]);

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
        <div className="flex min-w-0 flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_40%,rgba(48,132,255,0.16),#090c14_70%)] dot-grid p-5">
          {compiled.scene && (
            <RmxPlayer
              scene={compiled.scene}
              width={250}
              height={250}
              triggers={{ onTap: tapCount }}
              className="h-auto w-full max-w-[240px] cursor-pointer"
            />
          )}
          <div className="mt-3 flex items-center gap-2">
            {tab === 'orbit' && (
              <button
                type="button"
                onClick={() => setTapCount((c) => c + 1)}
                className="rn-btn-nav px-3 py-1.5 text-[10px]"
              >
                FIRE TAP
              </button>
            )}
            <Link href="/script" className="rn-btn-ghost py-1.5 text-[10px]">
              OPEN FULL IDE →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
