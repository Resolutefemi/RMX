export default function DocsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-4xl font-extrabold tracking-tight text-white">Documentation</h1>
      <p className="mt-3 text-slate-400">
        Quickstart guides for the RMX binary format, pure-Dart Flutter runtime, React Web runtime, and Rust CLI.
      </p>

      <div className="mt-10 space-y-10">
        <section id="quickstart" className="rounded-2xl border border-rmx-border bg-rmx-surface p-6">
          <h2 className="text-xl font-bold text-white">1. Quickstart</h2>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-rmx-bg p-4 font-mono text-xs text-blue-300">
{`git clone https://github.com/Resolutefemi/RMX.git
cd RMX
cd website && npm install && npm run dev`}
          </pre>
        </section>

        <section id="flutter" className="rounded-2xl border border-rmx-border bg-rmx-surface p-6">
          <h2 className="text-xl font-bold text-white">2. Flutter Runtime (Pure Dart · Zero NDK)</h2>
          <p className="mt-2 text-sm text-slate-400">
            Drop `rmx_flutter` into your Flutter app — no C++ compiler, no NDK, no watermarks.
          </p>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-rmx-bg p-4 font-mono text-xs text-blue-300">
{`final controller = RmxController()..setNumber('mood', 0.75);

RmxPlayer.binaryAsset(
  'assets/mascot.rmxb',
  controller: controller,
  width: 240,
  height: 240,
);`}
          </pre>
        </section>

        <section id="react" className="rounded-2xl border border-rmx-border bg-rmx-surface p-6">
          <h2 className="text-xl font-bold text-white">3. React / Web Runtime (`@rmx/react`)</h2>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-rmx-bg p-4 font-mono text-xs text-blue-300">
{`import { RmxPlayer } from '@/components/RmxPlayer';

<RmxPlayer
  scene={scene}
  width={320}
  height={320}
  inputs={{ mood: 0.6 }}
  triggers={{ onPress: count }}
/>`}
          </pre>
        </section>

        <section id="cli" className="rounded-2xl border border-rmx-border bg-rmx-surface p-6">
          <h2 className="text-xl font-bold text-white">4. Rust CLI &amp; `BlendState1D`</h2>
          <p className="mt-2 text-sm text-slate-400">
            Use `type: "blend1d"` in any state machine layer to blend smoothly between sorted animation stops driven by a numeric input.
          </p>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-rmx-bg p-4 font-mono text-xs text-blue-300">
{`{
  "Blend": {
    "type": "blend1d",
    "input": "mood",
    "stops": [
      { "value": 0, "animation": "Calm" },
      { "value": 1, "animation": "Excited" }
    ]
  }
}`}
          </pre>
        </section>
      </div>
    </div>
  );
}
