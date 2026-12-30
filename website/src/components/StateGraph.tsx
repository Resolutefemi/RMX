'use client';

import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { RmxScene } from '@/lib/presets';

interface Pos {
  x: number;
  y: number;
}

export function StateGraph({
  scene,
  onAddState,
}: {
  scene: RmxScene;
  onAddState: (name: string) => void;
}) {
  const smName = scene.artboard.defaultStateMachine;
  const sm = smName ? scene.stateMachines?.[smName] : undefined;
  const layer = sm?.layers?.[0];
  const stateNames = useMemo(() => Object.keys(layer?.states ?? {}), [layer?.states]);

  const [positions, setPositions] = useState<Record<string, Pos>>({});
  const [dragging, setDragging] = useState<{ id: string; ox: number; oy: number } | null>(null);

  const getPos = (name: string, idx: number): Pos =>
    positions[name] ?? {
      x: 24 + (idx % 2) * 140,
      y: 76 + Math.floor(idx / 2) * 96,
    };

  if (!layer || stateNames.length === 0) {
    return (
      <div className="rounded-[4px] border border-white/10 bg-black p-4 text-xs text-white/50">
        No state machine layer found in this scene.
      </div>
    );
  }

  const entryPos = getPos(layer.entry, Math.max(0, stateNames.indexOf(layer.entry)));

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/45">
          {smName} · {layer.name}
        </span>
        <button
          type="button"
          onClick={() => onAddState(`State${stateNames.length + 1}`)}
          className="inline-flex items-center gap-1 rounded-[3px] border border-white/12 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-white/80 hover:border-white/35"
        >
          <Plus className="h-2.5 w-2.5" /> State
        </button>
      </div>

      <div
        className="relative h-[300px] w-full select-none overflow-hidden rounded-[6px] border border-white/10 bg-[#05070d] dot-grid"
        onPointerMove={(e) => {
          if (!dragging) return;
          const r = e.currentTarget.getBoundingClientRect();
          setPositions((prev) => ({
            ...prev,
            [dragging.id]: {
              x: Math.max(8, Math.min(r.width - 120, e.clientX - r.left - dragging.ox)),
              y: Math.max(44, Math.min(r.height - 56, e.clientY - r.top - dragging.oy)),
            },
          }));
        }}
        onPointerUp={() => setDragging(null)}
        onPointerLeave={() => setDragging(null)}
      >
        {/* SVG Edges */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full">
          <defs>
            <marker id="rmx-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#3084FF" />
            </marker>
          </defs>

          {/* Entry Edge */}
          <path
            d={`M 68 34 C 68 56, ${entryPos.x + 56} ${entryPos.y - 24}, ${entryPos.x + 56} ${entryPos.y}`}
            stroke="#71ff19"
            strokeWidth="1.5"
            fill="none"
            strokeDasharray="4 3"
          />

          {/* State Transitions */}
          {(layer.transitions ?? []).map((tr, i) => {
            const fromIdx = stateNames.indexOf(tr.from === '*' ? layer.entry : tr.from);
            const toIdx = stateNames.indexOf(tr.to);
            if (fromIdx < 0 || toIdx < 0) return null;
            const p0 = getPos(stateNames[fromIdx], fromIdx);
            const p1 = getPos(stateNames[toIdx], toIdx);
            const sx = p0.x + 56;
            const sy = p0.y + 26;
            const ex = p1.x + 56;
            const ey = p1.y + 26;
            const cx = (sx + ex) / 2;
            const cy = Math.min(sy, ey) - 34 + (i % 2) * 68;
            return (
              <g key={`${tr.from}-${tr.to}-${i}`}>
                <path
                  d={`M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`}
                  stroke="#3084FF"
                  strokeWidth="1.5"
                  fill="none"
                  markerEnd="url(#rmx-arrow)"
                />
                {(tr.condition?.input || tr.exitTime !== undefined) && (
                  <text
                    x={cx}
                    y={cy + 4}
                    textAnchor="middle"
                    fill="#93c5fd"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {tr.condition?.input ?? `${tr.exitTime}%`}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Entry Node */}
        <div className="absolute left-6 top-3 rounded-full border border-[#71ff19]/50 bg-[#71ff19]/15 px-3 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-[#71ff19]">
          Entry
        </div>

        {/* Draggable State Boxes */}
        {stateNames.map((name, idx) => {
          const pos = getPos(name, idx);
          const def = layer.states[name];
          const isEntry = name === layer.entry;
          return (
            <div
              key={name}
              style={{ left: pos.x, top: pos.y }}
              onPointerDown={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setDragging({ id: name, ox: e.clientX - r.left, oy: e.clientY - r.top });
              }}
              className={`absolute w-[112px] cursor-grab rounded-[5px] border px-2.5 py-2 backdrop-blur active:cursor-grabbing ${
                isEntry
                  ? 'border-[#3084FF] bg-[#0f1d38]/95 shadow-[0_0_20px_rgba(48,132,255,0.3)]'
                  : 'border-white/20 bg-[#121212]/95 hover:border-white/40'
              }`}
            >
              <div className="truncate font-display text-[11px] font-bold uppercase text-white">{name}</div>
              <div className="mt-0.5 truncate font-mono text-[9px] text-white/55">
                {def.type === 'blend1d' ? `blend1d (${def.stops?.length ?? 0})` : def.animation ?? '—'}
              </div>
            </div>
          );
        })}
      </div>

      <p className="font-mono text-[10px] text-white/40">
        Drag state boxes to organize transitions.
      </p>
    </div>
  );
}
