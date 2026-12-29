'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Download } from 'lucide-react';
import { RmxPlayer } from '@/components/RmxPlayer';
import { RMX_PRESETS, type PresetMeta } from '@/lib/presets';

const CATEGORIES = ['All', 'UI', 'Interactive', 'Blend1D', 'Mascot'] as const;

export default function MarketplacePage() {
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>('All');
  const filtered = cat === 'All' ? RMX_PRESETS : RMX_PRESETS.filter((p) => p.category === cat);

  const downloadPreset = (p: PresetMeta) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(p.scene, null, 2)], { type: 'application/json' }));
    a.download = `${p.id}.rmx.json`;
    a.click();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-white">Marketplace</h1>
          <p className="mt-2 text-slate-400">
            Free, MIT-licensed interactive RMX scenes. Preview live, fork in Studio, or download `.rmx.json`.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                cat === c
                  ? 'bg-blue-600 text-white'
                  : 'border border-rmx-border bg-rmx-surface text-slate-300 hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map((p) => (
          <div key={p.id} className="flex flex-col rounded-2xl border border-rmx-border bg-rmx-surface p-4">
            <div className="flex items-center justify-center rounded-xl border border-rmx-border/70 bg-rmx-bg grid-bg p-4">
              <RmxPlayer scene={p.scene} width={200} height={200} />
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <h2 className="font-semibold text-white">{p.title}</h2>
              <span className="rounded bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                {p.category}
              </span>
            </div>
            <p className="mt-1.5 flex-1 text-xs text-slate-400">{p.description}</p>
            <div className="mt-3 flex flex-wrap gap-1">
              {p.tags.map((t) => (
                <span key={t} className="rounded-md border border-blue-500/20 bg-blue-500/10 px-1.5 py-0.5 text-[10px] text-blue-300">
                  {t}
                </span>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <Link
                href={`/studio?preset=${p.id}`}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
              >
                Open in Studio <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => downloadPreset(p)}
                className="inline-flex items-center justify-center rounded-lg border border-rmx-border bg-rmx-bg px-2.5 py-1.5 text-slate-300 hover:border-slate-500 hover:text-white"
                aria-label={`Download ${p.title}`}
              >
                <Download className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
