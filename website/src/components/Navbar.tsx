'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';

interface MenuItem {
  label: string;
  desc: string;
  href: string;
}

const MENUS: Record<string, { title: string; cols: MenuItem[][] }> = {
  PRODUCTS: {
    title: 'PRODUCTS',
    cols: [
      [
        { label: 'RMX STUDIO', desc: 'Browser editor, inspector, and timeline.', href: '/studio' },
        { label: 'RMX CLI', desc: 'Zero-dep Rust CLI for verify, build, codegen.', href: '/agents' },
        { label: 'BLENDSTATE1D', desc: 'Continuous animation blending from numbers.', href: '/#editor' },
      ],
      [
        { label: 'FLUTTER RUNTIME', desc: 'Pure Dart player with zero NDK bloat.', href: '/docs#flutter' },
        { label: 'WEB RUNTIME', desc: 'TypeScript + Canvas2D React component.', href: '/docs#react' },
        { label: '.RMXB FORMAT', desc: 'Single-file zlib-compressed scene bundle.', href: '/docs#cli' },
      ],
    ],
  },
  'USE CASES': {
    title: 'USE CASES',
    cols: [
      [
        { label: 'INTERACTIVE UI', desc: 'Tactile buttons, loaders, and micro-motion.', href: '/marketplace' },
        { label: 'APP MASCOTS', desc: 'Eye tracking, blinking, and tap reactions.', href: '/marketplace' },
      ],
      [
        { label: 'AI AGENT WORKFLOWS', desc: 'Generate, verify, and ship motion in CI.', href: '/agents' },
        { label: 'GAMES & HUD', desc: '60fps state machines & particle emitters.', href: '/studio?preset=flame' },
      ],
    ],
  },
  RESOURCES: {
    title: 'RESOURCES',
    cols: [
      [
        { label: 'DOCUMENTATION', desc: 'Schema, runtimes, and CLI commands.', href: '/docs' },
        { label: 'EXAMPLES', desc: '4 live interactive starter projects.', href: '/marketplace' },
      ],
      [
        { label: 'GITHUB', desc: 'MIT licensed source code & CI.', href: 'https://github.com/Resolutefemi/RMX' },
        { label: 'PRICING', desc: 'Free forever. Zero watermarks.', href: '/pricing' },
      ],
    ],
  },
};

export function Navbar() {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-50 border-b border-white/10 bg-black"
      onMouseLeave={() => setOpenMenu(null)}
    >
      <div className="rn-col flex h-16 items-center gap-7">
        {/* RMX Wordmark Logo */}
        <Link href="/" className="flex shrink-0 items-center" aria-label="RMX Home">
          <img src="/rmx-wordmark.svg" alt="RMX" width={78} height={22} className="h-[22px] w-auto" />
        </Link>

        {/* Primary Nav */}
        <nav className="hidden items-center gap-6 lg:flex">
          {Object.keys(MENUS).map((key) => (
            <button
              key={key}
              type="button"
              onMouseEnter={() => setOpenMenu(key)}
              onClick={() => setOpenMenu((cur) => (cur === key ? null : key))}
              className="inline-flex items-center gap-1.5 font-sans text-[12px] font-medium uppercase tracking-[0.08em] text-white/85 transition hover:text-white"
            >
              {key}
              <ChevronDown className={`h-3 w-3 opacity-60 transition ${openMenu === key ? 'rotate-180' : ''}`} />
            </button>
          ))}
          <Link href="/pricing" className="font-sans text-[12px] font-medium uppercase tracking-[0.08em] text-white/85 hover:text-white">
            PRICING
          </Link>
          <Link href="/script" className="font-sans text-[12px] font-medium uppercase tracking-[0.08em] text-white/85 hover:text-white">
            RMXSCRIPT
          </Link>
          <Link href="/mascot" className="font-sans text-[12px] font-medium uppercase tracking-[0.08em] text-white/85 hover:text-white">
            MASCOT LAB
          </Link>
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1.5 font-sans text-[12px] font-medium uppercase tracking-[0.08em] text-white/85 hover:text-white"
          >
            RMX REALM
            <span className="rounded-[3px] bg-rmx-amber px-[4px] py-[2px] font-mono text-[9px] font-medium leading-none tracking-[0.1em] text-black">
              NEW
            </span>
          </Link>
        </nav>

        {/* Right Utility */}
        <div className="ml-auto hidden items-center gap-5 lg:flex">
          <Link href="/docs" className="font-sans text-[12px] font-medium uppercase tracking-[0.08em] text-white/85 hover:text-white">
            DOCS
          </Link>
          <Link href="/studio" className="rn-btn-nav">
            GET STARTED
          </Link>
        </div>

        <button
          type="button"
          className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded border border-white/10 text-white lg:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mega-Menu Dropdown */}
      {openMenu && MENUS[openMenu] && (
        <div className="hidden border-t border-white/10 bg-black lg:block">
          <div className="rn-col grid grid-cols-12 gap-8 py-8">
            <div className="col-span-8 grid grid-cols-2 gap-8">
              {MENUS[openMenu].cols.map((col, idx) => (
                <div key={idx} className="space-y-4">
                  {col.map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setOpenMenu(null)}
                      className="group block"
                    >
                      <div className="font-mono text-[11px] font-medium tracking-[0.1em] text-white/90 group-hover:text-white">
                        {item.label}
                      </div>
                      <div className="mt-1 text-xs text-white/45 group-hover:text-white/75">
                        {item.desc}
                      </div>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
            <div className="col-span-4 rounded-[4px] border border-white/10 bg-white/[0.025] p-5">
              <div className="font-display text-xs font-bold uppercase tracking-wide text-white">
                RMX IS 100% OPEN SOURCE
              </div>
              <p className="mt-2 text-xs leading-relaxed text-white/55">
                MIT licensed, zero watermarks, zero NDK. Run Studio locally with <code className="text-white/80">rmx studio</code> or open it right in your browser.
              </p>
              <Link href="/studio" onClick={() => setOpenMenu(null)} className="rn-btn-ghost mt-4 w-full">
                OPEN EDITOR
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-black px-5 py-4 lg:hidden">
          <div className="flex flex-col gap-3">
            {[
              { href: '/studio', label: 'EDITOR' },
              { href: '/agents', label: 'AGENTS & CLI' },
              { href: '/marketplace', label: 'RMX REALM' },
              { href: '/pricing', label: 'PRICING' },
              { href: '/docs', label: 'DOCS' },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMobileOpen(false)}
                className="font-sans text-[12px] font-medium uppercase tracking-[0.08em] text-white/85"
              >
                {l.label}
              </Link>
            ))}
            <Link href="/studio" onClick={() => setMobileOpen(false)} className="rn-btn-primary mt-2 w-full">
              GET STARTED
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
