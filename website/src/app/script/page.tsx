'use client';

import { useMemo, useState } from 'react';
import { Download, RotateCcw, Sparkles } from 'lucide-react';
import { RmxPlayer } from '@/components/RmxPlayer';
import { compileRmxScript, generateRmxScriptFromPrompt, RMXSCRIPT_SAMPLES } from '@/lib/rmxscript';

export default function RmxScriptPage() {
  const [sampleKey, setSampleKey] = useState<string>('orbit');
  const [code, setCode] = useState<string>(RMXSCRIPT_SAMPLES.orbit.code);
  const [rightTab, setRightTab] = useState<'preview' | 'json'>('preview');
  const [tapCount, setTapCount] = useState(0);
  const [prompt, setPrompt] = useState('');

  const result = useMemo(() => compileRmxScript(code), [code]);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setCode(generateRmxScriptFromPrompt(prompt));
  };

  const loadSample = (k: string) => {
    setSampleKey(k);
    setCode(RMXSCRIPT_SAMPLES[k].code);
  };

  const exportRmxb = async () => {
    if (!result.scene) return;
    const raw = new TextEncoder().encode(JSON.stringify(result.scene));
    if (typeof CompressionStream === 'undefined') return;
    const cs = new CompressionStream('deflate');
    const w = cs.writable.getWriter();
    w.write(raw);
    w.close();
    const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
    const out = new Uint8Array(12 + compressed.length);
    out.set([82, 77, 88, 66, 1, 0], 0);
    new DataView(out.buffer).setUint32(6, compressed.length, true);
    out.set(compressed, 10);
    new DataView(out.buffer).setUint16(10 + compressed.length, 0, true);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([out], { type: 'application/octet-stream' }));
    a.download = `${(result.scene.artboard.name ?? 'script').toLowerCase()}.rmxb`;
    a.click();
  };

  return (
    <div className="bg-black py-14">
      <div className="rn-col">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-eyebrow text-[12px] font-medium uppercase tracking-[0.06em] text-[#aaaaaa]">
              RMXSCRIPT (.RMXS)
            </div>
            <h1 className="mt-2 font-display text-[32px] font-black uppercase leading-[1.05] text-white sm:text-[42px]">
              MOTION AS CODE
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] text-white/60">
              RMX&apos;s own open, human- and AI-agent-friendly scripting language — compiles instantly in the browser to `.rmx.json` and `.rmxb`.
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => loadSample(sampleKey)} className="rn-btn-ghost">
              <RotateCcw className="h-3.5 w-3.5" /> RESET
            </button>
            <button type="button" onClick={exportRmxb} disabled={!result.ok} className="rn-btn-primary disabled:opacity-40">
              <Download className="h-3.5 w-3.5" /> EXPORT .RMXB
            </button>
          </div>
        </div>

        {/* Prompt -> RMXScript Generator Bar */}
        <form onSubmit={handleGenerate} className="mt-8 flex flex-col gap-2 sm:flex-row">
          <div className="prism-border flex-1">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder='Try: "happy blue mascot face with eye tracking and gold sparks"'
              className="prism-inner h-10 w-full px-3.5 font-mono text-xs text-white placeholder:text-white/40 outline-none"
            />
          </div>
          <button type="submit" className="rn-btn-primary h-10 shrink-0">
            <Sparkles className="h-3.5 w-3.5" /> GENERATE .RMXS
          </button>
        </form>

        {/* IDE Window */}
        <div className="mt-4 overflow-hidden rounded-[6px] border border-white/12 bg-[#0a0a0a]">
          {/* Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#121212] px-3 py-2">
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(RMXSCRIPT_SAMPLES).map(([k, s]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => loadSample(k)}
                  className={`rounded-[3px] px-2.5 py-1 font-mono text-[11px] transition ${
                    sampleKey === k ? 'bg-white text-black font-medium' : 'text-white/60 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <span
                suppressHydrationWarning
                className={`font-mono text-[10px] uppercase tracking-[0.1em] ${result.ok ? 'text-[#71ff19]' : 'text-[#ff483c]'}`}
              >
                {result.ok ? `● COMPILED ${result.compileMs}ms` : `● ${result.errors.length} ERROR(S)`}
              </span>
              <div className="flex rounded-[3px] border border-white/10 bg-black p-0.5 font-mono text-[10px]">
                <button
                  type="button"
                  onClick={() => setRightTab('preview')}
                  className={`rounded-[2px] px-2 py-0.5 ${rightTab === 'preview' ? 'bg-white text-black' : 'text-white/55'}`}
                >
                  PREVIEW
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('json')}
                  className={`rounded-[2px] px-2 py-0.5 ${rightTab === 'json' ? 'bg-white text-black' : 'text-white/55'}`}
                >
                  JSON
                </button>
              </div>
            </div>
          </div>

          <div className="grid min-h-[440px] lg:grid-cols-2">
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              className="min-h-[380px] resize-none border-b border-white/10 bg-[#080808] p-4 font-mono text-[12px] leading-relaxed text-[#d4e8ff] outline-none lg:border-b-0 lg:border-r"
            />

            {rightTab === 'preview' ? (
              <div className="flex flex-col items-center justify-center bg-[#0d0d0d] dot-grid p-6">
                {result.scene ? (
                  <>
                    <RmxPlayer
                      scene={result.scene}
                      width={300}
                      height={300}
                      triggers={{ onTap: tapCount }}
                      className="cursor-pointer rounded-[4px]"
                    />
                    <div className="mt-4 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setTapCount((c) => c + 1)}
                        className="rn-btn-ghost"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#3084FF]" /> FIRE ON TAP
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="font-mono text-xs text-[#ff483c]">Fix errors to preview</p>
                )}
              </div>
            ) : (
              <pre className="max-h-[440px] overflow-auto bg-[#080808] p-4 font-mono text-[11px] leading-relaxed text-[#a8d8ff]">
                {result.scene ? JSON.stringify(result.scene, null, 2) : '// Fix syntax errors'}
              </pre>
            )}
          </div>

          {!result.ok && (
            <div className="border-t border-[#ff483c]/30 bg-[#1a0908] px-4 py-2.5 font-mono text-[11px] text-[#ff867c]">
              {result.errors.map((e) => (
                <div key={e}>{e}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
