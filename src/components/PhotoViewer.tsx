"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PhotoSectionConfig } from "@/lib/types";

interface PhotoViewerProps {
  config?: PhotoSectionConfig;
  roundedClass?: string;
}

export function PhotoViewer({ config, roundedClass = "rounded-2xl" }: PhotoViewerProps) {
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  if (!config || !config.enabled || config.photos.length === 0) {
    return null;
  }

  const photos = config.photos;
  const safeIndex = Math.min(index, photos.length - 1);

  const handlePrev = () => {
    setIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % photos.length);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      touchStartX.current = e.touches[0].clientX;
    }
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || photos.length <= 1) return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(diff) > 40) {
      if (diff > 0) handlePrev();
      else handleNext();
    }
    touchStartX.current = null;
  };

  const preventDefault = (e: React.SyntheticEvent) => {
    e.preventDefault();
  };

  if (config.mode === "grid") {
    const gridColsClass: Record<1 | 2 | 3 | 4, string> = {
      1: "grid-cols-1",
      2: "grid-cols-2",
      3: "grid-cols-3",
      4: "grid-cols-4",
    };
    const colsClass = gridColsClass[config.gridCols ?? 2] ?? "grid-cols-2";

    return (
      <div className={`grid gap-2 ${colsClass}`}>
        {photos.map((photo) => (
          <div
            key={photo.id}
            onContextMenu={preventDefault}
            className="photo-protected relative aspect-square overflow-hidden rounded-xl border border-[#e7ddd0] bg-[#f3ece2]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.url}
              alt={photo.caption || "웨딩 사진"}
              draggable={false}
              onContextMenu={preventDefault}
              className="photo-protected pointer-events-none h-full w-full object-cover"
            />
            <div className="absolute inset-0 z-10" onContextMenu={preventDefault} />
          </div>
        ))}
      </div>
    );
  }

  if (config.mode === "single" || photos.length === 1) {
    const photo = photos[0];
    return (
      <div
        onContextMenu={preventDefault}
        className={`photo-protected relative overflow-hidden border border-[#e7ddd0] bg-[#f3ece2] ${roundedClass}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.url}
          alt={photo.caption || "웨딩 사진"}
          draggable={false}
          onContextMenu={preventDefault}
          className="photo-protected pointer-events-none block max-h-[460px] w-full object-cover"
        />
        <div className="absolute inset-0 z-10" onContextMenu={preventDefault} />
        {photo.caption && (
          <p className="relative z-10 bg-white/90 px-3 py-2 text-center text-xs text-[#5c5146]">
            {photo.caption}
          </p>
        )}
      </div>
    );
  }

  // Slide mode
  const current = photos[safeIndex];
  return (
    <div className="space-y-2.5">
      <div
        onContextMenu={preventDefault}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className={`photo-protected relative overflow-hidden border border-[#e7ddd0] bg-[#f3ece2] ${roundedClass}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.url}
          alt={current.caption || `웨딩 사진 ${safeIndex + 1}`}
          draggable={false}
          onContextMenu={preventDefault}
          className="photo-protected pointer-events-none block h-80 w-full object-cover transition-opacity duration-300"
        />
        {/* Transparent anti-zoom / anti-long-press overlay */}
        <div className="absolute inset-0 z-10" onContextMenu={preventDefault} />

        <button
          type="button"
          onClick={handlePrev}
          aria-label="이전 사진"
          className="absolute left-2.5 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-xs transition hover:bg-black/55"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleNext}
          aria-label="다음 사진"
          className="absolute right-2.5 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-xs transition hover:bg-black/55"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <span className="absolute bottom-2.5 right-3 z-20 rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-medium text-white">
          {safeIndex + 1} / {photos.length}
        </span>
      </div>

      {current.caption && (
        <p className="text-center text-xs text-[#6b5e51]">{current.caption}</p>
      )}

      <div className="flex items-center justify-center gap-1.5">
        {photos.map((p, idx) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setIndex(idx)}
            aria-label={`${idx + 1}번 사진`}
            className={`h-1.5 rounded-full transition-all ${
              idx === safeIndex ? "w-5 bg-[#7c634d]" : "w-1.5 bg-[#d9cfc3]"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
