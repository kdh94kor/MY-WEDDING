"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyAddressButton({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-full border border-[#d9cfc3] bg-white px-3.5 py-1.5 text-xs font-medium text-[#5c5146] transition hover:bg-[#f5efe6]"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600" />
          <span>주소 복사됨</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          <span>주소 복사</span>
        </>
      )}
    </button>
  );
}
