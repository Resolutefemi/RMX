'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Github, Globe, Terminal } from 'lucide-react';

const COLS = [
  {
    title: 'PRODUCT',
    links: [
      { label: 'RMX Studio', href: '/studio' },
      { label: 'RMX CLI', href: '/agents' },
      { label: 'BlendState1D', href: '/#editor' },
      { label: 'Pricing', href: '/pricing' },
    ],
  },
  {
    title: 'COMMUNITY',
    links: [
      { label: 'RMX Realm', href: '/marketplace' },
      { label: 'GitHub', href: 'https://github.com/Resolutefemi/RMX' },
      { label: 'Issues', href: 'https://github.com/Resolutefemi/RMX/issues' },
      { label: 'MIT License', href: 'https://github.com/Resolutefemi/RMX/blob/main/LICENSE' },
    ],
  },
  {
    title: 'LEARN',
    links: [
      { label: 'Docs', href: '/docs' },
      { label: 'Flutter Runtime', href: '/docs#flutter' },
      { label: 'Web Runtime', href: '/docs#react' },
      { label: 'CLI Reference', href: '/docs#cli' },
    ],
  },
  {
    title: 'COMPANY',
    links: [
      { label: 'Open Source', href: '/pricing' },
      { label: 'Roadmap', href: 'https://github.com/Resolutefemi/RMX' },
      { label: 'Architecture', href: '/#onefile' },
    ],
  },
  {
    title: 'USE CASES',
    links: [
      { label: 'AI Agents', href: '/agents' },
      { label: 'Interactive UI', href: '/marketplace' },
      { label: 'Mascots', href: '/studio?preset=eyes' },
      { label: 'Particles', href: '/studio?preset=flame' },
    ],
  },
  {
    title: 'STARTERS',
    links: [
      { label: '3D Keycap', href: '/studio?preset=keycap' },
      { label: 'Eye Tracker', href: '/studio?preset=eyes' },
      { label: 'Blend Mood', href: '/studio?preset=mood' },
      { label: 'Streak Flame', href: '/studio?preset=flame' },
    ],
  },
];

export function Footer() {
  const [email, setEmail] = useState('');
  const [joined, setJoined] = useState(false);

  return (
    <footer className="bg-black">
      {/* Newsletter Strip */}
      <div className="border-y border-white/10">
        <div className="rn-col flex flex-col justify-between gap-6 py-9 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-display text-[20px] font-bold uppercase tracking-[0.01em] text-[#f1f1f1]">
              JOIN OUR NEWSLETTER
            </h2>
            <p className="mt-1 text-sm text-white/55">
              Release notes, runtime updates, and new community starters.
            </p>
          </div>
          <form
            className="flex w-full max-w-md gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (email.trim()) setJoined(true);
            }}
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={joined ? 'Subscribed — welcome to RMX' : 'Enter your email'}
              className="h-10 flex-1 rounded-[4px] border border-white/10 bg-white/[0.05] px-3 text-sm text-white placeholder:text-white/40 outline-none focus:border-white/30"
            />
            <button type="submit" className="rn-btn-nav h-10 px-4">
              {joined ? 'DONE' : 'SIGN UP'}
            </button>
          </form>
        </div>
      </div>

      {/* 6-Column Directory */}
      <div className="rn-col py-16">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-6">
          {COLS.map((c) => (
            <div key={c.title}>
              <h3 className="font-sans text-[12px] font-medium uppercase tracking-[0.08em] text-white">
                {c.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {c.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="text-[13px] text-white/50 underline decoration-white/15 underline-offset-4 transition hover:text-white hover:decoration-white/60"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center">
          <div>
            <img src="/rmx-wordmark.svg" alt="RMX" width={78} height={22} className="h-[22px] w-auto" />
            <p className="mt-2 text-xs text-white/45">
              Open-source interactive motion engine · MIT License · Zero watermarks · © {new Date().getFullYear()}
            </p>
          </div>
          <div className="flex items-center gap-4 text-white/50">
            <a href="https://github.com/Resolutefemi/RMX" target="_blank" rel="noreferrer" className="hover:text-white" aria-label="GitHub">
              <Github className="h-4 w-4" />
            </a>
            <Link href="/agents" className="hover:text-white" aria-label="CLI">
              <Terminal className="h-4 w-4" />
            </Link>
            <Link href="/marketplace" className="hover:text-white" aria-label="Realm">
              <Globe className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
