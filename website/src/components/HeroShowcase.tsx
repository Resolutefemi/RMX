'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Flame, Sparkles, Zap } from 'lucide-react';

const MASCOT_POSES = [
  { id: 'wave', label: 'Wave', file: '/mascots/wave.webp', hint: 'Greeting state · Idle breathe' },
  { id: 'excited-jump', label: 'Jump', file: '/mascots/excited-jump.webp', hint: 'Tap reaction · Spring hop' },
  { id: 'thinking', label: 'Think', file: '/mascots/thinking.webp', hint: 'Quiz loading · Gentle sway' },
  { id: 'confused', label: 'Confused', file: '/mascots/confused.webp', hint: 'Wrong answer · Tilt wobble' },
  { id: 'flame', label: 'Streak', file: '/mascots/flame.webp', hint: 'Daily streak · Energy aura' },
  { id: 'stopwatch', label: 'Timer', file: '/mascots/stopwatch.webp', hint: 'CBT countdown · Pulse' },
];

const SLIDES = [
  { id: 'mascot', label: 'Renance Mascot', tag: 'MASCOT RIG' },
  { id: 'appui', label: 'Interactive App UI', tag: 'LIVE UI' },
  { id: 'button', label: '3D Keyframe Switch', tag: '3D OBJECT' },
] as const;

export function HeroShowcase() {
  const [slide, setSlide] = useState<number>(0);
  const [poseIdx, setPoseIdx] = useState<number>(0);
  const [hopping, setHopping] = useState(false);
  const [streak, setStreak] = useState(14);
  const [xp, setXp] = useState(72);
  const [celebrating, setCelebrating] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [pressTotal, setPressTotal] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const pose = MASCOT_POSES[poseIdx];

  const triggerHop = () => {
    setHopping(true);
    setTimeout(() => setHopping(false), 450);
  };

  const completeQuiz = () => {
    setStreak((s) => s + 1);
    setXp((x) => (x >= 100 ? 35 : Math.min(100, x + 28)));
    setCelebrating(true);
    setTimeout(() => setCelebrating(false), 900);
  };

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 14;
    const ny = ((e.clientY - r.top) / r.height - 0.5) * -10;
    setTilt({ x: nx, y: ny });
  };

  return (
    <div className="rounded-[10px] border border-white/15 bg-black/75 p-3.5 shadow-[0_0_90px_-24px_rgba(48,132,255,0.5)] backdrop-blur-xl">
      {/* Interactive Stage */}
      <div
        className="relative flex min-h-[296px] flex-col items-center justify-center overflow-hidden rounded-[8px] border border-white/[0.08] bg-[radial-gradient(circle_at_50%_35%,rgba(48,132,255,0.22),#070b14_65%)] p-4"
        onPointerMove={handleMove}
        onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      >
        {slide === 0 && (
          <div className="flex w-full flex-col items-center">
            <div
              onClick={() => {
                setPoseIdx((i) => (i + 1) % MASCOT_POSES.length);
                triggerHop();
              }}
              style={{
                transform: `perspective(600px) rotateY(${tilt.x}deg) rotateX(${tilt.y}deg) ${
                  hopping ? 'translateY(-18px) scale(1.06)' : ''
                }`,
              }}
              className="relative flex h-44 w-44 cursor-pointer items-center justify-center transition-transform duration-200 ease-out"
              title="Click mascot to switch expression"
            >
              <div className="pointer-events-none absolute inset-4 rounded-full bg-[#3084FF]/20 blur-2xl" />
              <img
                src={pose.file}
                alt={`Renance mascot ${pose.label}`}
                className="relative z-10 h-44 w-44 select-none object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.65)]"
                draggable={false}
              />
            </div>

            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {MASCOT_POSES.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPoseIdx(idx);
                    triggerHop();
                  }}
                  className={`rounded-[4px] border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] transition ${
                    idx === poseIdx
                      ? 'border-white bg-white text-black font-semibold'
                      : 'border-white/15 bg-black/50 text-white/70 hover:border-white/40 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {slide === 1 && (
          <div className="w-full max-w-[290px] rounded-[12px] border border-white/12 bg-[#0c111d] p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src={celebrating ? '/mascots/excited-jump.webp' : '/mascots/flame.webp'}
                  alt="Renance streak mascot"
                  className={`h-11 w-11 rounded-[8px] bg-white/[0.05] object-contain p-0.5 transition-transform duration-300 ${
                    celebrating ? '-translate-y-1.5 scale-110' : ''
                  }`}
                />
                <div>
                  <div className="font-sans text-[13px] font-semibold text-white">Daily Study Streak</div>
                  <div className="flex items-center gap-1 font-mono text-[11px] text-[#ffa41c]">
                    <Flame className="h-3.5 w-3.5 fill-[#ffa41c]" /> {streak} DAYS
                  </div>
                </div>
              </div>
              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-[#19F2FF]">
                <Zap className="mr-0.5 inline h-2.5 w-2.5" /> {xp}%
              </span>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex justify-between font-mono text-[10px] text-white/50">
                <span>XP GOAL</span>
                <span className="text-white/80">{xp} / 100</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#3084FF] to-[#19F2FF] transition-all duration-500"
                  style={{ width: `${xp}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={completeQuiz}
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-white py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-black transition hover:bg-[#dfe0e3] active:scale-[0.98]"
            >
              {celebrating ? (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-[#3084FF]" /> STREAK +1!
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" /> COMPLETE QUIZ
                </>
              )}
            </button>
          </div>
        )}

        {slide === 2 && (
          <div className="flex w-full flex-col items-center">
            <button
              type="button"
              onClick={() => {
                setPressed(true);
                setPressTotal((c) => c + 1);
                setTimeout(() => setPressed(false), 180);
              }}
              style={{
                transform: `perspective(600px) rotateY(${tilt.x}deg) rotateX(${tilt.y}deg) ${
                  pressed ? 'translateY(8px) scale(0.95)' : ''
                }`,
              }}
              className="relative cursor-pointer transition-transform duration-150 ease-out"
              aria-label="Press 3D Keyframe Button"
            >
              <div
                className={`pointer-events-none absolute inset-6 rounded-full bg-[#3084FF]/30 blur-2xl transition-opacity duration-150 ${
                  pressed ? 'opacity-100' : 'opacity-40'
                }`}
              />
              <img
                src="/mascots/rmx-keyframe-button.jpg"
                alt="RMX 3D Mechanical Keyframe Switch"
                className="relative z-10 h-52 w-52 select-none rounded-[16px] object-cover mix-blend-lighten"
                draggable={false}
              />
            </button>
            <span className="mt-2 font-mono text-[10px] uppercase tracking-[0.1em] text-white/55">
              CLICK SWITCH · {pressTotal} PRESS{pressTotal === 1 ? '' : 'ES'}
            </span>
          </div>
        )}
      </div>

      {/* Segmented Slide Switcher */}
      <div className="mt-3 flex gap-1.5">
        {SLIDES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSlide(idx)}
            className={`h-1 flex-1 rounded-full transition ${
              idx === slide ? 'bg-[#3084FF]' : 'bg-white/15 hover:bg-white/35'
            }`}
            aria-label={`Show ${s.label}`}
          />
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-white/45">
        <span>
          0{slide + 1} / 0{SLIDES.length} · {SLIDES[slide].label}
        </span>
        <span className="text-white/70">{SLIDES[slide].tag}</span>
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="truncate text-[12px] text-white/60">
          {slide === 0 ? pose.hint : slide === 1 ? 'Tap Complete Quiz to animate streak' : 'Click 3D switch to test spring trigger'}
        </span>
        <Link
          href={slide === 0 ? '/mascot' : '/studio'}
          className="rn-btn-ghost shrink-0 py-1.5 text-[10px]"
        >
          OPEN LAB <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
