import React from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Sparkles,
  Grid2x2,
} from 'lucide-react';
import { CONTENT, TOTAL_HIDDEN_STARS } from '../content.js';

/**
 * Floating constellation progress bar + playback controls.
 * Every control maintains at least 44x44px touch targets on mobile.
 */
export default function ConstellationNav({
  sceneIndex,
  totalScenes,
  isPaused,
  isMuted,
  collectedStarsCount,
  autoProgress = 0,
  onPrev,
  onNext,
  onTogglePause,
  onToggleMute,
  onOpenPicker,
  onSelectScene,
  minimal = false,
}) {
  // Hidden cleanly for a pure distraction-free cinema experience (toggle via content.js)
  if (!CONTENT.features.showNavigationChrome) return null;

  // Subtle wave y-offsets so the dots draw a true romantic constellation
  const starOffsets = [4, -4, 3, -5, 2, -4, 4, -3, 2];

  return (
    <>
      {/* Top minimal chrome: Constellation progress + mute + scene picker */}
      <div className="pt-safe px-safe pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 pb-2">
        {/* Left: Constellation bar (hidden on Opening scene so only mute icon remains) */}
        {minimal ? (
          <div />
        ) : (
        <button
          type="button"
          onClick={onOpenPicker}
          aria-label="Open scene constellation menu"
          className="glass-pill pointer-events-auto flex min-h-[44px] items-center gap-2 rounded-full px-3.5 py-1.5 transition active:scale-95"
        >
          <div className="relative flex items-center gap-2.5 sm:gap-3">
            {/* Connecting constellation filament */}
            <svg
              className="pointer-events-none absolute inset-x-0 top-1/2 h-6 w-full -translate-y-1/2 overflow-visible"
              viewBox="0 0 140 24"
              preserveAspectRatio="none"
            >
              <polyline
                points={Array.from({ length: totalScenes }, (_, i) => {
                  const x = (i / Math.max(1, totalScenes - 1)) * 140;
                  const y = 12 + (starOffsets[i] || 0);
                  return `${x},${y}`;
                }).join(' ')}
                fill="none"
                stroke="rgba(245, 216, 168, 0.22)"
                strokeWidth="1"
              />
              <polyline
                points={Array.from({ length: Math.max(1, sceneIndex + 1) }, (_, i) => {
                  const x = (i / Math.max(1, totalScenes - 1)) * 140;
                  const y = 12 + (starOffsets[i] || 0);
                  return `${x},${y}`;
                }).join(' ')}
                fill="none"
                stroke="rgba(245, 216, 168, 0.85)"
                strokeWidth="1.35"
              />
            </svg>

            {Array.from({ length: totalScenes }, (_, i) => {
              const lit = i <= sceneIndex;
              const active = i === sceneIndex;
              return (
                <span
                  key={i}
                  onClick={(e) => {
                    if (onSelectScene) {
                      e.stopPropagation();
                      onSelectScene(i);
                    }
                  }}
                  style={{ transform: `translateY(${starOffsets[i] || 0}px)` }}
                  className="relative z-10 flex h-3.5 w-3.5 items-center justify-center"
                >
                  <motion.span
                    animate={{
                      scale: active ? [1, 1.35, 1] : lit ? 1 : 0.72,
                      opacity: active ? 1 : lit ? 0.92 : 0.34,
                    }}
                    transition={
                      active
                        ? { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                        : { duration: 0.4 }
                    }
                    className="block rounded-full"
                    style={{
                      width: active ? 7 : lit ? 5.5 : 4.5,
                      height: active ? 7 : lit ? 5.5 : 4.5,
                      background: active
                        ? '#fff5e4'
                        : lit
                          ? '#f5d8a8'
                          : 'rgba(255,244,240,0.45)',
                      boxShadow: active
                        ? '0 0 10px rgba(247, 168, 196, 0.95), 0 0 18px rgba(245, 216, 168, 0.8)'
                        : lit
                          ? '0 0 6px rgba(245, 216, 168, 0.65)'
                          : 'none',
                    }}
                  />
                </span>
              );
            })}
          </div>
          <Grid2x2 className="ml-1 hidden h-3.5 w-3.5 text-[#f5d8a8]/75 sm:block" />
        </button>
        )}

        {/* Right: Hidden stars indicator (if enabled & any found) + Audio toggle */}
        <div className="pointer-events-auto flex items-center gap-2">
          {!minimal && CONTENT.features.enableHiddenStars && collectedStarsCount > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-pill flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-xs tracking-wider text-[#f5d8a8]"
              // title="Golden stars found"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#fde6a6]" />
              <span className="tabular-nums">
                {collectedStarsCount}/{TOTAL_HIDDEN_STARS}
              </span>
            </motion.div>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
            className="glass-pill flex h-[44px] w-[44px] items-center justify-center rounded-full text-[#fdf4f0]/90 transition hover:text-[#f5d8a8] active:scale-95"
          >
            {isMuted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </div>

      {/* Bottom slim controls (hidden on opening screen before entering) */}
      {!minimal && (
        <div className="pb-safe px-safe pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between pt-2">
          <div className="glass-pill pointer-events-auto flex items-center gap-1 rounded-full p-1">
            <button
              type="button"
              onClick={onPrev}
              disabled={sceneIndex === 0}
              aria-label="Previous scene"
              className="flex h-[44px] w-[44px] items-center justify-center rounded-full text-[#fdf4f0]/90 transition hover:bg-white/10 disabled:opacity-30 active:scale-95"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={onTogglePause}
              aria-label={isPaused ? 'Resume experience' : 'Pause experience'}
              className="relative flex h-[44px] w-[44px] items-center justify-center rounded-full text-[#f5d8a8] transition hover:bg-white/10 active:scale-95"
            >
              {/* Delicate circular auto-advance progress ring */}
              <svg className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 44 44">
                <circle
                  cx="22"
                  cy="22"
                  r="18"
                  fill="none"
                  stroke="rgba(245, 216, 168, 0.16)"
                  strokeWidth="1.5"
                />
                <circle
                  cx="22"
                  cy="22"
                  r="18"
                  fill="none"
                  stroke="rgba(245, 216, 168, 0.72)"
                  strokeWidth="1.5"
                  strokeDasharray={113.1}
                  strokeDashoffset={113.1 * (1 - Math.max(0, Math.min(1, autoProgress)))}
                  strokeLinecap="round"
                />
              </svg>
              {isPaused ? <Play className="ml-0.5 h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={sceneIndex >= totalScenes - 1}
              aria-label="Next scene"
              className="flex h-[44px] w-[44px] items-center justify-center rounded-full text-[#fdf4f0]/90 transition hover:bg-white/10 disabled:opacity-30 active:scale-95"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Active chapter caption */}
          <div className="glass-pill pointer-events-none hidden max-w-[180px] truncate rounded-full px-3.5 py-2 text-xs tracking-[0.14em] text-[#f5d8a8]/85 uppercase sm:block">
            {CONTENT.scenes[sceneIndex]?.short}
          </div>
        </div>
      )}
    </>
  );
}
