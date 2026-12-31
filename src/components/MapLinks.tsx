"use client";

import { Map } from "lucide-react";

interface MapLinksProps {
  query: string;
  compact?: boolean;
}

export function MapLinks({ query, compact = false }: MapLinksProps) {
  const encoded = encodeURIComponent(query.trim());
  const naverUrl = `https://map.naver.com/p/search/${encoded}`;
  const kakaoUrl = `https://map.kakao.com/link/search/${encoded}`;

  return (
    <div
      className={`flex items-center gap-1.5 ${compact ? "" : "justify-center"}`}
      onClick={(e) => e.stopPropagation()}
    >
      <a
        href={naverUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1 rounded-full border border-[#d6e8d4] bg-[#f4fbf3] font-medium text-[#1b7f2a] transition hover:bg-[#e7f6e5] ${
          compact ? "px-2.5 py-1 text-[10px]" : "px-3.5 py-1.5 text-xs"
        }`}
      >
        <Map className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
        <span>네이버 지도</span>
      </a>
      <a
        href={kakaoUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1 rounded-full border border-[#f0e0a8] bg-[#fffbe8] font-medium text-[#7a5b00] transition hover:bg-[#fef4c7] ${
          compact ? "px-2.5 py-1 text-[10px]" : "px-3.5 py-1.5 text-xs"
        }`}
      >
        <Map className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
        <span>카카오맵</span>
      </a>
    </div>
  );
}
