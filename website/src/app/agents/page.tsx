import Link from 'next/link';
import { LiveCodeIde } from '@/components/LiveCodeIde';
import { PrismCopyCard } from '@/components/PrismCopyCard';
import { FaqAccordion } from '@/components/FaqAccordion';

const AGENT_FAQS = [
  {
    q: 'Which coding agents work with RMX CLI?',
    a: 'Any agent that can read files and run shell commands — Claude Code, Codex, Cursor, Windsurf, Antigravity, or CI pipelines.',
  },
  {
    q: 'How does an agent validate its own animation?',
    a: 'Running `rmx verify <project>` checks every node target, transition state, BlendState1D input/stop, and asset path deterministically.',
  },
  {
    q: 'Can agents convert static PNG mascots or SVGs automatically?',
    a: 'Yes. `rmx png2rig` wraps any PNG in an idle-breathing + tap-hop state machine, and `rmx svg2rmx` converts SVG paths and shapes to RMX nodes.',
  },
];

const POINTS = [
  {
    title: 'CHECK WHAT YOU BUILT',
    body: 'Deterministic `rmx verify` checks every target ID, transition, asset path, and BlendState1D stop.',
  },
  {
    title: 'TEXT YOU CAN DIFF',
    body: 'Clean `.rmx.json` scenes live inside Git alongside your app code — no opaque binary blobs.',
  },
  {
    title: 'WORKS WITH EVERY AGENT',
    body: 'Claude Code, Codex, Cursor, Antigravity, or any shell runner can invoke `rmx` directly.',
  },
];

export default function AgentsPage() {
  return (
    <div className="bg-black py-20">
      <div className="rn-col">
        {/* Split Hero */}
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="font-eyebrow text-[12px] font-medium uppercase tracking-[0.06em] text-[#aaaaaa]">
              RMX FOR AGENTS
            </div>
            <h1 className="mt-3 font-display text-[36px] font-black uppercase leading-[1.02] tracking-[-0.03em] text-white sm:text-[48px]">
              BUILD RMX WITH YOUR AI AGENT
            </h1>
            <p className="mt-4 text-[16px] leading-[1.6] text-white/65">
              A fast Rust CLI and schema-validated JSON scene format let AI coding agents generate, auto-rig, verify, and ship interactive motion without ever opening a GUI.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/docs#cli" className="rn-btn-primary">
                CLI DOCS
              </Link>
              <Link href="/studio" className="rn-btn-ghost">
                OPEN EDITOR
              </Link>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            {POINTS.map((p) => (
              <div key={p.title} className="border-t border-white/15 pt-5">
                <h2 className="font-sans text-[12px] font-medium uppercase tracking-[0.08em] text-white">
                  {p.title}
                </h2>
                <p className="mt-1.5 text-[15px] text-[#aaaaaa]">{p.body}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Live IDE */}
        <div className="mt-16">
          <LiveCodeIde />
        </div>

        {/* 3 Prismatic Install Cards */}
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <PrismCopyCard label="AUTO-RIG PNG MASCOT" command="rmx png2rig mascot.png --out ./mascot" />
          <PrismCopyCard label="CONVERT SVG VECTOR" command="rmx svg2rmx logo.svg --out ./logo/scene.rmx.json" />
          <PrismCopyCard label="BUILD & CODEGEN" command="rmx build ./mascot --out mascot.rmxb && rmx codegen ./mascot --lang dart" />
        </div>

        <div className="mt-14">
          <FaqAccordion title="QUESTIONS ABOUT AGENTS IN RMX" items={AGENT_FAQS} />
        </div>
      </div>
    </div>
  );
}
