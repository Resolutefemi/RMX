import Link from 'next/link';
import { ArrowRight, Check, Minus } from 'lucide-react';
import { HeroInteractive } from '@/components/HeroInteractive';
import { LiveCodeIde } from '@/components/LiveCodeIde';
import { PrismCopyCard } from '@/components/PrismCopyCard';

const SHOWCASE_CARDS = [
  { id: 'mascot-wave', title: 'Renance Wave Rig', category: 'MASCOT', img: '/mascots/wave.webp', href: '/mascot' },
  { id: 'keyframe-3d', title: '3D Keyframe Switch', category: '3D OBJECT', img: '/mascots/rmx-keyframe-button.jpg', href: '/studio', blend: true },
  { id: 'streak-flame', title: 'Streak Flame Mascot', category: 'APP UI', img: '/mascots/flame.webp', href: '/mascot' },
  { id: 'cbt-timer', title: 'CBT Timer Companion', category: 'INTERACTIVE', img: '/mascots/stopwatch.webp', href: '/mascot' },
];

const WORKFLOW_STEPS = [
  {
    n: '01',
    title: 'START WITH A PROMPT OR ASSET',
    body: 'Hand your coding agent a prompt, SVG logo, or PNG mascot. RMX generates clean, schema-valid .rmx.json.',
  },
  {
    n: '02',
    title: 'AUTO-RIG WITH ONE COMMAND',
    body: 'rmx png2rig scaffolds breathing loops, tap-hop state machines, and hitboxes automatically.',
  },
  {
    n: '03',
    title: 'SHAPE IT IN RMX STUDIO',
    body: 'Fine-tune positions by dragging nodes, insert keyframes on the timeline, and scrub live at 60fps.',
  },
  {
    n: '04',
    title: 'VERIFY & DIFF IN GIT',
    body: 'Plain-text .rmx.json diffs cleanly in pull requests while rmx verify catches broken targets in CI.',
  },
  {
    n: '05',
    title: 'SHIP ONE .RMXB EVERYWHERE',
    body: 'Compile once into a compact zlib-compressed .rmxb bundle and run identically on Flutter and Web.',
  },
];

const BENTO_FEATURES = [
  { title: 'STATE MACHINES', body: 'Layers, transitions, exit times, triggers, and click listeners baked straight into the file.', span: true },
  { title: 'BLENDSTATE1D', body: 'Smoothly interpolate between sorted animation stops from any numeric input.', span: false },
  { title: 'POINTERFOLLOW', body: 'Clamped gaze and cursor constraints with zero manual math.', span: false },
  { title: '2-BONE IK', body: 'Analytical inverse kinematics for expressive arms, legs, and appendages.', span: false },
  { title: 'PARTICLE EMITTERS', body: 'Built-in gravity, spread, lifetime, and color palette emitters at 60fps.', span: false },
  { title: 'LIVE .RMX.JSON IDE', body: 'Edit visually in Studio or directly in JSON with lossless 1:1 round-trip syncing.', span: true },
];

const RUNTIMES = [
  'WEB',
  'REACT',
  'NEXT.JS',
  'FLUTTER',
  'DART',
  'ANDROID',
  'IOS',
];

const COMPARISON = [
  ['Interactive state machines', true, false],
  ['Pointer tracking & 2-bone IK', true, false],
  ['AI-agent verifiable schema', true, false],
  ['Pure-Dart zero-NDK Flutter player', true, false],
  ['Single-file zlib binary bundle', true, false],
  ['Standard SEO document pages', false, true],
];

const TESTIMONIALS = [
  {
    name: 'Tunde A.',
    handle: '@tunde_flutter',
    quote: 'Replaced 1.4 MB of PNG loops and C++ runtime bloat with a 12 KB pure-Dart RMX bundle. Zero NDK headaches.',
  },
  {
    name: 'Maya Chen',
    handle: '@mayachen_dev',
    quote: 'Because scenes are clean JSON, our coding agent builds and verifies new UI motion right inside GitHub Actions.',
  },
  {
    name: 'David Okoro',
    handle: '@dokoro_ui',
    quote: 'The BlendState1D slider and browser `.rmxb` export feel magical — and zero watermarks on commercial releases.',
  },
];

export default function HomePage() {
  return (
    <div className="bg-black">
      {/* 1. HERO (#000000) */}
      <HeroInteractive />

      {/* 2. RMX REALM CAROUSEL (#0e0e0e) */}
      <section className="rn-band border-t border-white/10 bg-[#0e0e0e]">
        <div className="rn-col">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="font-eyebrow text-[12px] font-medium uppercase tracking-[0.06em] text-[#aaaaaa]">
                RMX REALM
              </div>
              <h2 className="mt-3 font-display text-[30px] font-black uppercase leading-[1.08] tracking-[-0.01em] text-white sm:text-[34px]">
                COMMUNITY &amp; STARTER SHOWCASE
              </h2>
            </div>
            <div className="border-t border-white/15 pt-5 lg:col-span-6">
              <p className="text-[16px] leading-[1.6] text-white/65">
                Explore live, MIT-licensed interactive scenes. Open any starter directly in RMX Studio, tweak its state machine, or export `.rmxb`.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/marketplace" className="rn-btn-ghost">
                  EXPLORE REALM
                </Link>
                <Link href="/studio" className="rn-btn-ghost">
                  OPEN STUDIO
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {SHOWCASE_CARDS.map((p) => (
              <Link
                key={p.id}
                href={p.href}
                className="rn-card group rounded-[6px] p-3 transition hover:border-white/25"
              >
                <div className="flex aspect-video items-center justify-center overflow-hidden rounded-[4px] bg-[radial-gradient(circle_at_50%_40%,rgba(48,132,255,0.16),#000000_72%)] p-2">
                  <img
                    src={p.img}
                    alt={p.title}
                    className={`h-32 w-32 object-contain transition duration-300 group-hover:scale-110 ${
                      p.blend ? 'rounded-[10px] mix-blend-lighten' : 'drop-shadow-[0_10px_20px_rgba(0,0,0,0.65)]'
                    }`}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <h3 className="font-sans text-[12px] font-medium uppercase tracking-[0.08em] text-white">
                    {p.title}
                  </h3>
                  <span className="font-mono text-[10px] text-white/45 group-hover:text-white">
                    PLAY →
                  </span>
                </div>
                <p className="mt-1 font-mono text-[10px] text-white/45">{p.category}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. STICKY HOW IT WORKS (#000000) */}
      <section className="rn-band border-t border-white/10 bg-black">
        <div className="rn-col grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <div className="font-eyebrow text-[12px] font-medium uppercase tracking-[0.06em] text-[#aaaaaa]">
                HOW IT WORKS
              </div>
              <h2 className="mt-3 font-display text-[30px] font-black uppercase leading-[1.08] text-white sm:text-[34px]">
                DIRECT YOUR AGENT. THEN SHAPE IT BY HAND.
              </h2>
              <p className="mt-4 text-[16px] leading-[1.6] text-white/60">
                Let coding agents scaffold valid motion files at machine speed, then polish timing and feel right inside RMX Studio.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/agents" className="rn-btn-primary">
                  CLI DOCS
                </Link>
                <Link href="/studio" className="rn-btn-ghost">
                  OPEN EDITOR
                </Link>
              </div>
              <div className="mt-10 hidden space-y-2 border-t border-white/10 pt-6 lg:block">
                {WORKFLOW_STEPS.map((s) => (
                  <div key={s.n} className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.1em] text-white/50">
                    <span className="text-white/80">{s.n}</span>
                    <span>{s.title}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="min-w-0 space-y-10 lg:col-span-7 lg:space-y-12">
            {WORKFLOW_STEPS.map((s) => (
              <div key={s.n} className="min-w-0 border-t border-white/15 pt-6">
                <div className="font-mono text-[12px] tracking-[0.12em] text-white/45">{s.n}</div>
                <h3 className="mt-2 break-words font-display text-[18px] font-bold uppercase tracking-[0.01em] text-[#f1f1f1] sm:text-[20px]">
                  {s.title}
                </h3>
                <p className="mt-2 break-words text-[14px] leading-[1.6] text-[#aaaaaa] sm:text-[15px]">{s.body}</p>
              </div>
            ))}
            <PrismCopyCard
              label="COPY STARTER PROMPT"
              command="Create a BlendState1D mascot in RMX with Calm & Excited stops and verify it with rmx verify."
            />
          </div>
        </div>
      </section>

      {/* 4. EDITOR BENTO GRID (#0e0e0e) */}
      <section id="editor" className="rn-band border-t border-white/10 bg-[#0e0e0e]">
        <div className="rn-col">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="font-eyebrow text-[12px] font-medium uppercase tracking-[0.06em] text-[#aaaaaa]">
                RMX STUDIO
              </div>
              <h2 className="mt-3 font-display text-[30px] font-black uppercase leading-[1.08] text-white sm:text-[34px]">
                DESIGN. ANIMATE. SHIP.
              </h2>
            </div>
            <div className="border-t border-white/15 pt-5 lg:col-span-6">
              <p className="text-[16px] leading-[1.6] text-white/65">
                Drag nodes directly on the canvas, scrub frames, insert keyframes, tune BlendState1D sliders, and export compressed `.rmxb` straight from your browser.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/studio" className="rn-btn-primary">
                  OPEN THE EDITOR
                </Link>
                <Link href="/docs" className="rn-btn-ghost">
                  ALL FEATURES
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-14 overflow-hidden rounded-[6px] border border-white/10 bg-black">
            <div className="flex items-center justify-between border-b border-white/10 bg-[#121212] px-4 py-2 font-mono text-[11px] text-white/60">
              <span>RMX STUDIO · LIVE INTERACTIVE PREVIEW</span>
              <Link href="/studio?preset=eyes" className="text-white hover:underline">
                OPEN FULL EDITOR →
              </Link>
            </div>
            <div className="grid items-center gap-6 bg-[radial-gradient(circle_at_50%_30%,rgba(48,132,255,0.14),#070707_70%)] dot-grid p-8 md:grid-cols-3">
              <div className="flex flex-col items-center">
                <img src="/mascots/excited-jump.webp" alt="Jump mascot" className="h-36 w-36 object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)]" />
                <span className="mt-3 font-mono text-[10px] uppercase tracking-[0.1em] text-white/55">
                  Spring Hop Trigger
                </span>
              </div>
              <div className="flex flex-col items-center">
                <img src="/mascots/rmx-keyframe-button.jpg" alt="3D Keyframe Switch" className="h-36 w-36 rounded-[12px] object-cover mix-blend-lighten" />
                <span className="mt-3 font-mono text-[10px] uppercase tracking-[0.1em] text-white/55">
                  3D Keyframe Switch
                </span>
              </div>
              <div className="flex flex-col items-center">
                <img src="/mascots/thinking.webp" alt="Thinking mascot" className="h-36 w-36 object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)]" />
                <span className="mt-3 font-mono text-[10px] uppercase tracking-[0.1em] text-white/55">
                  8-State Expression Rig
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {BENTO_FEATURES.map((f) => (
              <div
                key={f.title}
                className={`rn-card rounded-[4px] p-6 ${f.span ? 'md:col-span-2' : ''}`}
              >
                <h3 className="font-sans text-[12px] font-medium uppercase tracking-[0.08em] text-white">
                  {f.title}
                </h3>
                <p className="mt-2.5 text-[15px] leading-[1.5] text-[#aaaaaa]">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. CLI & PRISMATIC INSTALL CARDS (#000000) */}
      <section className="rn-band border-t border-white/10 bg-black">
        <div className="rn-col">
          <div className="grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="min-w-0 lg:col-span-5">
              <div className="font-eyebrow text-[12px] font-medium uppercase tracking-[0.06em] text-[#aaaaaa]">
                RMX CLI
              </div>
              <h2 className="mt-3 font-display text-[30px] font-black uppercase leading-[1.08] text-white sm:text-[34px]">
                HEADLESS. SCRIPTED. CI-READY.
              </h2>
              <p className="mt-4 text-[16px] leading-[1.6] text-white/60">
                Compile scenes, auto-rig PNGs, convert SVGs, and generate strongly typed Dart/TypeScript bindings from a single fast Rust binary.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/agents" className="rn-btn-ghost">CLI DOCS</Link>
                <Link href="/docs#cli" className="rn-btn-ghost">SCHEMA</Link>
              </div>
            </div>
            <div className="min-w-0 space-y-6 lg:col-span-7">
              <div className="border-t border-white/15 pt-5">
                <h3 className="font-sans text-[12px] font-medium uppercase tracking-[0.08em] text-white">CHECK WHAT YOU BUILT</h3>
                <p className="mt-1.5 text-[15px] text-[#aaaaaa]">Deterministic validation catches missing targets, bad Blend1D stops, and broken transitions before deploy.</p>
              </div>
              <div className="border-t border-white/15 pt-5">
                <h3 className="font-sans text-[12px] font-medium uppercase tracking-[0.08em] text-white">TEXT YOU CAN DIFF</h3>
                <p className="mt-1.5 text-[15px] text-[#aaaaaa]">Human-readable `.rmx.json` keeps every keyframe reviewable inside standard Git pull requests.</p>
              </div>
              <div className="border-t border-white/15 pt-5">
                <h3 className="font-sans text-[12px] font-medium uppercase tracking-[0.08em] text-white">WORK OFFLINE</h3>
                <p className="mt-1.5 text-[15px] text-[#aaaaaa]">Zero accounts, zero cloud sync required. `rmx studio` serves everything locally on port 4173.</p>
              </div>
            </div>
          </div>

          {/* Live Code IDE Split Pane */}
          <div className="mt-14">
            <LiveCodeIde />
          </div>

          {/* 3 Prismatic Install Cards */}
          <div className="mt-10 grid min-w-0 gap-4 md:grid-cols-3">
            <PrismCopyCard label="BUILD RUST CLI" command="cargo build --release" />
            <PrismCopyCard label="VERIFY & COMPILE" command="rmx build examples/blend_mood" />
            <PrismCopyCard label="LAUNCH LOCAL STUDIO" command="rmx studio . --port 4173" />
          </div>
        </div>
      </section>

      {/* 6. ONE FILE / RUNTIMES (#0e0e0e) */}
      <section id="onefile" className="rn-band border-t border-white/10 bg-[#0e0e0e]">
        <div className="rn-col">
          <div className="max-w-2xl">
            <div className="font-eyebrow text-[12px] font-medium uppercase tracking-[0.06em] text-[#aaaaaa]">
              ONE FILE
            </div>
            <h2 className="mt-3 font-display text-[30px] font-black uppercase leading-[1.08] text-white sm:text-[34px]">
              NO TRANSLATION. NO HANDOFF. NO DRIFT.
            </h2>
            <p className="mt-4 text-[16px] leading-[1.6] text-white/60">
              Your `.rmxb` asset runs identically on pure-Dart Flutter and Canvas2D React — no native NDK, no C++ toolchain, no watermarks.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {RUNTIMES.map((rt) => (
              <div
                key={rt}
                className="rn-card flex h-16 items-center justify-center rounded-[4px] font-mono text-[11px] font-medium tracking-[0.12em] text-white/75"
              >
                {rt}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. COMPARISON MATRIX (#000000) */}
      <section className="rn-band border-t border-white/10 bg-black">
        <div className="rn-col">
          <div className="font-eyebrow text-[12px] font-medium uppercase tracking-[0.06em] text-[#aaaaaa]">
            DECISION MATRIX
          </div>
          <h2 className="mt-3 font-display text-[30px] font-black uppercase leading-[1.08] text-white sm:text-[34px]">
            RMX OR HTML?
          </h2>

          <div className="mt-10 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-white/15 font-mono text-[11px] uppercase tracking-[0.12em] text-white/50">
                  <th className="py-4 pr-4">USE IT WHEN</th>
                  <th className="px-4 py-4 text-center text-white">RMX</th>
                  <th className="px-4 py-4 text-center">HTML</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map(([label, rmx, html]) => (
                  <tr key={String(label)} className="border-b border-white/10 text-[15px]">
                    <td className="py-4 pr-4 text-white/80">{label}</td>
                    <td className="px-4 py-4 text-center">
                      {rmx ? <Check className="mx-auto h-4 w-4 text-white" /> : <Minus className="mx-auto h-4 w-4 text-white/25" />}
                    </td>
                    <td className="px-4 py-4 text-center">
                      {html ? <Check className="mx-auto h-4 w-4 text-white/70" /> : <Minus className="mx-auto h-4 w-4 text-white/25" />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 8. TESTIMONIALS (#111111) */}
      <section className="rn-band border-t border-white/10 bg-[#111111]">
        <div className="rn-col">
          <h2 className="font-display text-[26px] font-black uppercase leading-[1.1] text-white sm:text-[32px]">
            BUILT FOR TEAMS WHO REFUSE WATERMARKS
          </h2>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div key={t.handle} className="border-t border-white/15 pt-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-white/10 font-mono text-xs font-bold text-white">
                    {t.name[0]}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">{t.name}</div>
                    <div className="font-mono text-[11px] text-white/45">{t.handle}</div>
                  </div>
                </div>
                <p className="mt-4 text-[14px] leading-[1.6] text-white/70">{t.quote}</p>
              </div>
            ))}
          </div>
          <div className="mt-12">
            <Link href="/studio" className="rn-btn-primary">
              START BUILDING FREE <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
