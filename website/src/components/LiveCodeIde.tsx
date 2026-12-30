'use client';

import { useState } from 'react';
import { RmxPlayer } from '@/components/RmxPlayer';
import { RMX_PRESETS } from '@/lib/presets';

const TABS = [
  { id: 'mood', file: 'mood.rmx.json' },
  { id: 'keycap', file: 'keycap.rmx.json' },
  { id: 'eyes', file: 'eyes.rmx.json' },
];

export function LiveCodeIde() {
  const [tab, setTab] = useState('mood');
  const preset = RMX_PRESETS.find((p) => p.id === tab) ?? RMX_PRESETS[0];
  const [mood, setMood] = useState(0.5);

  return (
    <div className="w-full min-w-0 max-w-full overflow-hidden rounded-[6px] border border-white/10 bg-[#0a0a0a]">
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
                  ? 'bg-white text-black font-medium'
                  : 'text-white/55 hover:bg-white/5 hover:text-white'
              }`}
            >
              {t.file}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.1em] text-white/45">
          <span>60 FPS</span>
          <span className="text-[#71ff19]">● COMPILED 0.4ms</span>
        </div>
      </div>

      {/* Split Pane */}
      <div className="grid min-w-0 lg:grid-cols-2">
        <pre className="min-w-0 max-h-[380px] overflow-auto border-b border-white/10 bg-[#080808] p-4 font-mono text-[11px] leading-relaxed text-[#a8d8ff] lg:border-b-0 lg:border-r">
          {JSON.stringify(preset.scene, null, 2)}
        </pre>
        <div className="flex min-w-0 flex-col items-center justify-center bg-[#0d0d0d] dot-grid p-4 sm:p-6">
          <RmxPlayer
            scene={preset.scene}
            width={260}
            height={260}
            inputs={tab === 'mood' ? { mood } : {}}
            className="h-auto w-full max-w-[260px]"
          />
          {tab === 'mood' && (
            <label className="mt-4 flex w-56 items-center gap-2 font-mono text-[11px] text-white/70">
              <span>MOOD</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={mood}
                onChange={(e) => setMood(Number(e.target.value))}
                className="flex-1 accent-white"
              />
              <span>{mood.toFixed(2)}</span>
            </label>
          )}
        </div>
      </div>
    </div>
  );
}
