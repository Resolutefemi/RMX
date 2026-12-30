'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function PrismCopyCard({ label, command }: { label: string; command: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="prism-border w-full min-w-0 max-w-full overflow-hidden">
      <button
        type="button"
        onClick={onCopy}
        className="prism-inner flex w-full min-w-0 items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#111111]"
      >
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/45">{label}</div>
          <div className="mt-1 truncate font-mono text-[12px] text-white">{command}</div>
        </div>
        <span className="shrink-0 rounded-[4px] border border-white/10 bg-white/5 p-1.5 text-white/80">
          {copied ? <Check className="h-3.5 w-3.5 text-[#71ff19]" /> : <Copy className="h-3.5 w-3.5" />}
        </span>
      </button>
    </div>
  );
}
