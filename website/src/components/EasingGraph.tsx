'use client';

export type EaseMode = 'linear' | 'hold' | 'easeIn' | 'easeOut' | 'easeInOut' | 'spring';

const MODES: EaseMode[] = ['easeInOut', 'spring', 'easeOut', 'easeIn', 'linear', 'hold'];

function evalCurve(t: number, mode: EaseMode): number {
  if (mode === 'hold') return t < 1 ? 0 : 1;
  if (mode === 'easeIn') return t * t * t;
  if (mode === 'easeOut') return 1 - (1 - t) ** 3;
  if (mode === 'easeInOut') return t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;
  if (mode === 'spring') return 1 - Math.exp(-6 * t) * Math.cos(10 * t);
  return t;
}

export function EasingGraph({
  value,
  onChange,
}: {
  value: EaseMode;
  onChange: (mode: EaseMode) => void;
}) {
  const w = 180;
  const h = 76;
  const pad = 12;
  const pts: string[] = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const v = evalCurve(t, value);
    const x = pad + t * (w - pad * 2);
    const y = h - pad - v * (h - pad * 2.4);
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }

  return (
    <div className="rounded-[4px] border border-white/10 bg-black p-2.5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/45">
          Keyframe Ease Curve
        </span>
        <span className="font-mono text-[10px] text-[#3084FF]">{value}</span>
      </div>
      <div className="mt-2 flex items-center justify-center rounded-[3px] border border-white/[0.06] bg-[#05070d] p-1">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-[68px] w-full">
          <line x1={pad} y1={h - pad} x2={w - pad} y2={h - pad} stroke="rgba(255,255,255,0.1)" />
          <line x1={pad} y1={pad} x2={pad} y2={h - pad} stroke="rgba(255,255,255,0.1)" />
          <line
            x1={pad}
            y1={h - pad}
            x2={w - pad}
            y2={pad * 1.4}
            stroke="rgba(255,255,255,0.08)"
            strokeDasharray="3 3"
          />
          <path d={pts.join(' ')} stroke="#3084FF" strokeWidth="2" fill="none" strokeLinecap="round" />
          <circle cx={pad} cy={h - pad} r="3" fill="#ffffff" />
          <circle cx={w - pad} cy={h - pad - evalCurve(1, value) * (h - pad * 2.4)} r="3" fill="#71ff19" />
        </svg>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1">
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => onChange(m)}
            className={`rounded-[3px] border py-1 font-mono text-[9px] uppercase tracking-[0.04em] transition ${
              value === m
                ? 'border-white bg-white text-black font-semibold'
                : 'border-white/10 bg-[#0e0e0e] text-white/60 hover:border-white/30 hover:text-white'
            }`}
          >
            {m}
          </button>
        ))}
      </div>
    </div>
  );
}
