"use client";

import { useEffect } from "react";

export function ZoomGuard() {
  useEffect(() => {
    let lastTouchEnd = 0;

    const preventGesture = (e: Event) => {
      e.preventDefault();
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length > 0) return;
      const now = Date.now();
      const target = e.target as HTMLElement | null;
      const isInteractive = Boolean(
        target?.closest("button, a, input, textarea, select, label")
      );
      if (!isInteractive && now - lastTouchEnd <= 300) {
        e.preventDefault();
      }
      lastTouchEnd = now;
    };

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ["+", "=", "-", "_", "0"].includes(e.key)) {
        e.preventDefault();
      }
    };

    const nonPassive: AddEventListenerOptions = { passive: false };

    document.addEventListener("gesturestart", preventGesture, nonPassive);
    document.addEventListener("gesturechange", preventGesture, nonPassive);
    document.addEventListener("gestureend", preventGesture, nonPassive);
    document.addEventListener("touchstart", handleTouchStart, nonPassive);
    document.addEventListener("touchmove", handleTouchMove, nonPassive);
    document.addEventListener("touchend", handleTouchEnd, nonPassive);
    window.addEventListener("wheel", handleWheel, nonPassive);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("gesturestart", preventGesture);
      document.removeEventListener("gesturechange", preventGesture);
      document.removeEventListener("gestureend", preventGesture);
      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return null;
}
