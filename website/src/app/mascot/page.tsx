'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, Mic, MicOff, Sparkles, Upload } from 'lucide-react';

interface ExprDef {
  id: string;
  label: string;
  badge: string;
  animClass: string;
  motionDesc: string;
  accent: string;
}

const EXPRESSIONS: ExprDef[] = [
  { id: 'happy', label: 'Happy', badge: '✨', animClass: 'animate-bounce', motionDesc: 'Soft joyful hop + sparkle burst', accent: '#71ff19' },
  { id: 'excited', label: 'Excited', badge: '⚡', animClass: 'animate-pulse', motionDesc: 'Fast scale pulse + energy aura', accent: '#ffa41c' },
  { id: 'thinking', label: 'Thinking', badge: '🤔', animClass: '', motionDesc: 'Slow head tilt + floating dots', accent: '#19f2ff' },
  { id: 'confused', label: 'Confused', badge: '❓', animClass: '', motionDesc: 'Side wobble + floating question mark', accent: '#3084ff' },
  { id: 'angry', label: 'Angry', badge: '💢', animClass: '', motionDesc: 'Micro shake + red pulse rim', accent: '#ff483c' },
  { id: 'sad', label: 'Sad', badge: '💧', animClass: '', motionDesc: 'Drooped posture + slow sigh', accent: '#60a5fa' },
  { id: 'sleepy', label: 'Sleepy', badge: '💤', animClass: '', motionDesc: 'Gentle breathe + floating Zzz', accent: '#a78bfa' },
  { id: 'celebrate', label: 'Celebrate', badge: '🎉', animClass: 'animate-bounce', motionDesc: 'High hop + golden confetti burst', accent: '#facc15' },
];

const VARIANTS = [
  { id: 'default', label: 'Original', filter: 'none' },
  { id: 'fire', label: 'Fire Red', filter: 'hue-rotate(140deg) saturate(1.25)' },
  { id: 'mint', label: 'Mint Pro', filter: 'hue-rotate(-55deg) saturate(1.15)' },
  { id: 'gold', label: 'Gold Legend', filter: 'hue-rotate(185deg) saturate(1.3) brightness(1.06)' },
  { id: 'violet', label: 'Cyber Violet', filter: 'hue-rotate(60deg) saturate(1.2)' },
  { id: 'midnight', label: 'Midnight', filter: 'grayscale(0.35) brightness(0.75) contrast(1.15)' },
];

const DEFAULT_MASCOT_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
    <ellipse cx="120" cy="212" rx="68" ry="14" fill="rgba(0,0,0,0.35)"/>
    <circle cx="64" cy="70" r="28" fill="#0f3d7a"/>
    <circle cx="176" cy="70" r="28" fill="#0f3d7a"/>
    <circle cx="120" cy="126" r="78" fill="#1e90ff"/>
    <rect x="64" y="102" width="112" height="48" rx="24" fill="#0f3d7a"/>
    <circle cx="94" cy="126" r="18" fill="#ffffff"/>
    <circle cx="146" cy="126" r="18" fill="#ffffff"/>
    <circle cx="96" cy="126" r="9" fill="#081426"/>
    <circle cx="148" cy="126" r="9" fill="#081426"/>
    <circle cx="99" cy="122" r="3" fill="#ffffff"/>
    <circle cx="151" cy="122" r="3" fill="#ffffff"/>
    <ellipse cx="120" cy="156" rx="26" ry="18" fill="#e8f4ff"/>
    <ellipse cx="120" cy="150" rx="9" ry="6" fill="#0f3d7a"/>
    <path d="M107 162 Q120 172 133 162" stroke="#0f3d7a" stroke-width="4" fill="none" stroke-linecap="round"/>
  </svg>`);

function buildExpressionScene(mascotName: string) {
  const animations: Record<string, object> = {};
  const states: Record<string, object> = {};
  const inputs: Record<string, object> = {};
  const transitions: Array<object> = [];

  for (const ex of EXPRESSIONS) {
    const animName = `Expr_${ex.id}`;
    states[ex.id] = { animation: animName };
    inputs[`expr_${ex.id}`] = { type: 'trigger' };
    transitions.push({ from: '*', to: ex.id, condition: { input: `expr_${ex.id}` } });

    const scaleYPeak = ex.id === 'excited' || ex.id === 'celebrate' ? 1.1 : ex.id === 'sad' ? 0.94 : 1.04;
    const yPeak = ex.id === 'happy' || ex.id === 'celebrate' ? 150 : ex.id === 'sad' ? 182 : 164;
    const rotPeak = ex.id === 'thinking' ? -0.08 : ex.id === 'confused' ? 0.12 : ex.id === 'angry' ? 0.04 : 0;

    animations[animName] = {
      duration: 90,
      fps: 60,
      loop: 'loop',
      tracks: [
        {
          target: 'rig_root',
          property: 'y',
          keyframes: [
            { frame: 0, value: 170, ease: 'easeInOut' },
            { frame: 45, value: yPeak, ease: 'easeInOut' },
            { frame: 90, value: 170 },
          ],
        },
        {
          target: 'rig_root',
          property: 'scaleY',
          keyframes: [
            { frame: 0, value: 1.0, ease: 'easeInOut' },
            { frame: 45, value: scaleYPeak, ease: 'easeInOut' },
            { frame: 90, value: 1.0 },
          ],
        },
        ...(rotPeak !== 0
          ? [
              {
                target: 'rig_root',
                property: 'rotation',
                keyframes: [
                  { frame: 0, value: 0, ease: 'easeInOut' },
                  { frame: 45, value: rotPeak, ease: 'easeInOut' },
                  { frame: 90, value: 0 },
                ],
              },
            ]
          : []),
      ],
    };
  }

  return {
    rmx: '1.0',
    artboard: { name: mascotName, width: 320, height: 320, defaultStateMachine: 'MascotExpressions' },
    assets: { character: { type: 'image', file: 'assets/mascot.png' } },
    nodes: [
      { id: 'shadow', type: 'ellipse', x: 160, y: 282, width: 140, height: 22, fill: '#33000000' },
      {
        id: 'rig_root',
        type: 'group',
        x: 160,
        y: 170,
        children: [{ id: 'sprite', type: 'image', asset: 'character', x: 0, y: 0, width: 220, height: 220 }],
      },
    ],
    animations,
    stateMachines: {
      MascotExpressions: {
        inputs,
        layers: [{ name: 'Expressions', entry: 'happy', states, transitions }],
      },
    },
  };
}

export default function MascotLabPage() {
  const [imgSrc, setImgSrc] = useState<string>(DEFAULT_MASCOT_SVG);
  const [mascotName, setMascotName] = useState<string>('RenanceMascot');
  const [activeExpr, setActiveExpr] = useState<ExprDef>(EXPRESSIONS[0]);
  const [activeVariant, setActiveVariant] = useState(VARIANTS[0]);
  const [voiceLevel, setVoiceLevel] = useState<number>(0);
  const [micActive, setMicActive] = useState<boolean>(false);
  const micRef = useRef<{ stream: MediaStream; ctx: AudioContext; raf: number } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const stopMic = () => {
    if (micRef.current) {
      cancelAnimationFrame(micRef.current.raf);
      micRef.current.stream.getTracks().forEach((t) => t.stop());
      micRef.current.ctx.close().catch(() => {});
      micRef.current = null;
    }
    setMicActive(false);
    setVoiceLevel(0);
  };

  const toggleMic = async () => {
    if (micActive) {
      stopMic();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setVoiceLevel(Math.min(1, avg / 90));
        if (micRef.current) micRef.current.raf = requestAnimationFrame(loop);
      };
      micRef.current = { stream, ctx, raf: requestAnimationFrame(loop) };
      setMicActive(true);
    } catch {
      setMicActive(false);
    }
  };

  useEffect(() => () => stopMic(), []);

  const onUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImgSrc(reader.result);
        setMascotName(file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_]/g, '') || 'Mascot');
      }
    };
    reader.readAsDataURL(file);
  };

  const exportPack = () => {
    const scene = buildExpressionScene(mascotName);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(scene, null, 2)], { type: 'application/json' }));
    a.download = `${mascotName.toLowerCase()}_8_expressions.rmx.json`;
    a.click();
  };

  return (
    <div className="bg-black py-14">
      <div className="rn-col">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-eyebrow text-[12px] font-medium uppercase tracking-[0.06em] text-[#aaaaaa]">
              SINGLE-UPLOAD MASCOT LAB
            </div>
            <h1 className="mt-2 font-display text-[32px] font-black uppercase leading-[1.05] text-white sm:text-[42px]">
              1 MASCOT → 8 EXPRESSIONS &amp; 6 TYPES
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] text-white/60">
              Upload one single mascot PNG/JPG/WebP. RMX generates a complete rigged state machine with 8 animated expressions and instant zero-weight colorway variants.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUpload(f);
              }}
            />
            <button type="button" onClick={() => fileRef.current?.click()} className="rn-btn-ghost">
              <Upload className="h-3.5 w-3.5" /> UPLOAD 1 MASCOT
            </button>
            <button type="button" onClick={exportPack} className="rn-btn-primary">
              <Download className="h-3.5 w-3.5" /> EXPORT 8-STATE .RMX.JSON
            </button>
          </div>
        </div>

        {/* Interactive Stage */}
        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          {/* Preview Card */}
          <div className="lg:col-span-5">
            <div className="relative flex flex-col items-center justify-center rounded-[6px] border border-white/12 bg-[#0a0a0a] dot-grid p-8">
              <span
                className="absolute right-4 top-4 rounded-[3px] px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-black"
                style={{ backgroundColor: activeExpr.accent }}
              >
                {activeExpr.badge} {activeExpr.label}
              </span>
              <div className="relative flex h-64 w-64 items-center justify-center">
                {voiceLevel > 0.05 && (
                  <div
                    className="pointer-events-none absolute inset-4 rounded-full border-2 border-[#3084FF] transition-transform duration-75"
                    style={{
                      transform: `scale(${1 + voiceLevel * 0.28})`,
                      opacity: Math.min(0.85, voiceLevel),
                    }}
                  />
                )}
                <img
                  src={imgSrc}
                  alt={mascotName}
                  style={{
                    filter: activeVariant.filter,
                    transform: voiceLevel > 0.04 ? `scale(${1 + voiceLevel * 0.08}, ${1 + voiceLevel * 0.14}) translateY(${-voiceLevel * 8}px)` : undefined,
                  }}
                  className={`h-52 w-52 object-contain transition-all duration-300 ${
                    activeExpr.id === 'thinking'
                      ? '-rotate-6'
                      : activeExpr.id === 'confused'
                        ? 'rotate-6'
                        : activeExpr.id === 'sad'
                          ? 'translate-y-3 scale-95 opacity-90'
                          : activeExpr.id === 'sleepy'
                            ? 'translate-y-2 opacity-80'
                            : activeExpr.id === 'angry'
                              ? 'scale-105'
                              : ''
                  } ${activeExpr.animClass}`}
                />
                <span className="pointer-events-none absolute -top-1 right-4 text-3xl drop-shadow">
                  {activeExpr.badge}
                </span>
              </div>
              <div className="mt-4 text-center">
                <div className="font-display text-sm font-bold uppercase text-white">
                  {mascotName} · {activeVariant.label}
                </div>
                <p className="mt-1 text-xs text-white/55">{activeExpr.motionDesc}</p>
              </div>
            </div>

            {/* Voice Lip-Sync Control */}
            <div className="mt-5 rounded-[4px] border border-white/12 bg-[#0e0e0e] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/60">
                  LIVE VOICE LIP-SYNC
                </span>
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] ${
                    micActive ? 'bg-[#ff483c] text-white' : 'bg-white text-black'
                  }`}
                >
                  {micActive ? <MicOff className="h-3 w-3" /> : <Mic className="h-3 w-3" />}
                  {micActive ? 'STOP MIC' : 'ENABLE MIC'}
                </button>
              </div>
              <label className="mt-2.5 flex items-center gap-2 font-mono text-[10px] text-white/50">
                <span>TEST LEVEL</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={voiceLevel}
                  onChange={(e) => setVoiceLevel(Number(e.target.value))}
                  className="flex-1 accent-[#3084FF]"
                />
                <span className="w-8 text-right text-white/80">{voiceLevel.toFixed(2)}</span>
              </label>
            </div>

            {/* Variants Bar */}
            <div className="mt-5">
              <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/45">
                INSTANT TYPE / COLORWAY VARIANTS (0 KB EXTRA)
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {VARIANTS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setActiveVariant(v)}
                    className={`rounded-[4px] border px-3 py-1.5 font-mono text-[11px] transition ${
                      activeVariant.id === v.id
                        ? 'border-white bg-white text-black font-medium'
                        : 'border-white/10 bg-[#0e0e0e] text-white/70 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 8 Expression Cards */}
          <div className="lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/45">
                AUTO-GENERATED EXPRESSIONS (CLICK TO PREVIEW)
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#71ff19]">
                <Sparkles className="h-3 w-3" /> 8 READY STATES
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {EXPRESSIONS.map((ex) => {
                const selected = ex.id === activeExpr.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setActiveExpr(ex)}
                    className={`flex flex-col items-center rounded-[4px] border p-3 text-center transition ${
                      selected
                        ? 'border-white/50 bg-[#141414]'
                        : 'border-white/10 bg-[#0a0a0a] hover:border-white/25'
                    }`}
                  >
                    <div className="relative flex h-24 w-24 items-center justify-center rounded-[3px] bg-black dot-grid">
                      <img
                        src={imgSrc}
                        alt={ex.label}
                        style={{ filter: activeVariant.filter }}
                        className="h-16 w-16 object-contain"
                      />
                      <span className="absolute right-1 top-1 text-base">{ex.badge}</span>
                    </div>
                    <div className="mt-2.5 font-sans text-[12px] font-medium uppercase tracking-[0.06em] text-white">
                      {ex.label}
                    </div>
                    <div className="mt-0.5 font-mono text-[9px] text-white/45">expr_{ex.id}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
