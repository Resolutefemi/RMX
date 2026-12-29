'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface FaqItem {
  q: string;
  a: string;
}

export function FaqAccordion({ title, items }: { title: string; items: FaqItem[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="border-t border-white/10 py-16">
      <h2 className="font-display text-[24px] font-bold uppercase tracking-[0.01em] text-[#f1f1f1]">
        {title}
      </h2>
      <div className="mt-8 divide-y divide-white/12 border-y border-white/12">
        {items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.q}>
              <button
                type="button"
                onClick={() => setOpenIdx((cur) => (cur === idx ? null : idx))}
                className="flex w-full items-center justify-between gap-4 py-5 text-left"
              >
                <span className="font-sans text-[15px] font-medium text-white">{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-white/50 transition ${isOpen ? 'rotate-180 text-white' : ''}`}
                />
              </button>
              {isOpen && (
                <p className="pb-5 pr-8 text-[14px] leading-[1.6] text-[#aaaaaa]">{item.a}</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
