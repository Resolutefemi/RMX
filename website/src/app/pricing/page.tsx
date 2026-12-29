'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check } from 'lucide-react';
import { PrismCopyCard } from '@/components/PrismCopyCard';
import { FaqAccordion } from '@/components/FaqAccordion';

const PRICING_FAQS = [
  {
    q: 'Is RMX really free for commercial apps?',
    a: 'Yes. RMX is released under the permissive MIT License. You can ship unlimited commercial mobile, desktop, and web apps with zero royalties and zero watermarks.',
  },
  {
    q: 'Do I need an account or cloud subscription to use RMX Studio?',
    a: 'No. Use RMX Studio directly in the browser or run `rmx studio . --port 4173` completely offline on your own machine.',
  },
  {
    q: 'What is the difference between `.rmx.json` and `.rmxb`?',
    a: '`.rmx.json` is the human-readable source format designed for Git diffs and AI agents. `.rmxb` is the compact zlib-compressed binary bundle with embedded assets for production apps.',
  },
  {
    q: 'Does the Flutter runtime require Android NDK or C++ compilation?',
    a: 'No. `rmx_flutter` is 100% pure Dart built on `package:flutter/widgets.dart` with zero native C++ dependencies.',
  },
];

const TIERS = [
  {
    name: 'COMMUNITY',
    cap: 'UNLIMITED SEATS',
    price: '$0',
    sub: 'FOREVER · MIT',
    cta: 'GET STARTED',
    href: '/studio',
    highlight: true,
    choose: 'Ship unlimited commercial apps with zero watermarks and full source ownership.',
    features: [
      'RMX Studio browser & local server',
      'Unlimited `.rmx.json` & `.rmxb` exports',
      'Pure-Dart Flutter runtime (zero NDK)',
      'Zero-dep React Canvas2D runtime',
      'Rust CLI (`verify`, `build`, `codegen`)',
      'BlendState1D & 2-bone IK solver',
    ],
  },
  {
    name: 'TEAMS',
    cap: 'SELF-HOSTED CI',
    price: '$0',
    sub: 'FOREVER · MIT',
    cta: 'READ DOCS',
    href: '/docs',
    highlight: false,
    choose: 'Collaborate via Git PRs with diffable `.rmx.json` and automated CI checks.',
    features: [
      'Everything in Community',
      'GitHub Actions CI verification',
      'Typed Dart & TS codegen',
      'Lossless 1:1 round-trip editor',
      'No cloud lock-in or accounts',
    ],
  },
  {
    name: 'AGENTS',
    cap: 'UNLIMITED AUTOMATION',
    price: '$0',
    sub: 'FOREVER · MIT',
    cta: 'CLI DOCS',
    href: '/agents',
    highlight: false,
    choose: 'Let AI coding agents generate, auto-rig, verify, and compile scenes.',
    features: [
      '`rmx png2rig` mascot scaffolding',
      '`rmx svg2rmx` vector conversion',
      'Headless Python PNG preview',
      'Strict schema error reporting',
      'Zero API keys or rate limits',
    ],
  },
  {
    name: 'ENTERPRISE',
    cap: 'FORK & EMBED',
    price: '$0',
    sub: 'MIT LICENSE',
    cta: 'VIEW GITHUB',
    href: 'https://github.com/Resolutefemi/RMX',
    highlight: false,
    choose: 'Full freedom to modify, white-label, and redistribute inside your own product.',
    features: [
      'Permissive MIT license',
      'Zero proprietary watermarks',
      'Offline-first architecture',
      'Custom runtime embedding',
      'No revenue caps or seat fees',
    ],
  },
];

export default function PricingPage() {
  const [billing, setBilling] = useState<'YEARLY' | 'MONTHLY'>('YEARLY');

  return (
    <div className="bg-black py-20">
      <div className="rn-col">
        <div className="font-eyebrow text-[12px] font-medium uppercase tracking-[0.06em] text-[#aaaaaa]">
          PRICING
        </div>
        <h1 className="mt-3 font-display text-[36px] font-black uppercase leading-[1.02] tracking-[-0.03em] text-white sm:text-[48px]">
          BUILD AND SHIP FOR FREE
        </h1>
        <p className="mt-4 max-w-2xl text-[16px] text-white/60">
          Unlike proprietary motion editors, RMX has no seat fees, no export paywalls, and no forced watermarks.
        </p>

        {/* Pill Toggle (rive.app style) */}
        <div className="mt-8 inline-flex rounded-[4px] border border-white/15 bg-black p-1">
          {(['YEARLY', 'MONTHLY'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setBilling(mode)}
              className={`rounded-[3px] px-4 py-1.5 font-mono text-[11px] font-medium tracking-[0.1em] transition ${
                billing === mode ? 'bg-[#0e0e0e] text-white border border-white/15' : 'text-white/50 hover:text-white'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        {/* 4-Column Tiers */}
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {TIERS.map((t) => (
            <div
              key={t.name}
              className={`flex flex-col rounded-[4px] border p-6 ${
                t.highlight ? 'border-white/30 bg-[#0e0e0e]' : 'border-white/12 bg-black'
              }`}
            >
              <div className="font-display text-[16px] font-bold uppercase tracking-wide text-white">
                {t.name}
              </div>
              <div className="mt-1 font-eyebrow text-[11px] uppercase tracking-[0.06em] text-white/45">
                {t.cap}
              </div>
              <div className="mt-6 flex items-baseline gap-2">
                <span className="font-display text-[40px] font-black leading-none text-white">
                  {t.price}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/45">
                  {billing === 'YEARLY' ? t.sub : '/MONTH · MIT'}
                </span>
              </div>

              <Link
                href={t.href}
                className={`mt-6 w-full ${t.highlight ? 'rn-btn-primary' : 'rn-btn-ghost'}`}
              >
                {t.cta}
              </Link>

              <div className="mt-6 border-t border-white/12 pt-5">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/45">
                  CHOOSE IF YOU NEED TO
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-white/70">{t.choose}</p>
              </div>

              <div className="mt-6 border-t border-white/12 pt-5">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/45">
                  KEY FEATURES
                </div>
                <ul className="mt-3 space-y-2.5 text-[13px] text-white/75">
                  {t.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#71ff19]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-14">
          <PrismCopyCard
            label="BUILD WITH YOUR CODING AGENT"
            command="rmx png2rig mascot.png --out ./mascot && rmx verify ./mascot && rmx build ./mascot --out mascot.rmxb"
          />
        </div>

        <div className="mt-10">
          <FaqAccordion title="QUESTIONS ABOUT PLANS AND LICENSE" items={PRICING_FAQS} />
        </div>
      </div>
    </div>
  );
}
