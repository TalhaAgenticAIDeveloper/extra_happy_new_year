import React, { useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CONTENT } from '../content.js';

export default function LoadingScreen({ progress = 0, ready = false, onEnter }) {
  const tappedRef = useRef(false);

  const sparkles = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        id: i,
        left: `${((i * 37 + 11) % 94) + 3}%`,
        top: `${((i * 53 + 7) % 88) + 6}%`,
        size: (i % 3) + 1.5,
        dur: `${2.4 + (i % 4) * 0.7}s`,
        delay: `${(i % 5) * 0.35}s`,
      })),
    []
  );

  const handleEnter = () => {
    if (tappedRef.current || !ready) return;
    tappedRef.current = true;
    onEnter?.();
  };

  return (
    <motion.div
      key="loader"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#070312] px-6 text-center select-none"
    >
      {/* Radial velvet aura */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(114, 48, 152, 0.34), rgba(28, 10, 48, 0.88) 54%, #070312 100%)',
        }}
      />

      {/* Soft blush top glow once ready */}
      <motion.div
        animate={{ opacity: ready ? 0.55 : 0 }}
        transition={{ duration: 1.2, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 42% at 50% 58%, rgba(247, 168, 196, 0.2), transparent 72%)',
        }}
      />

      {/* Twinkling starlets */}
      {sparkles.map((s) => (
        <span
          key={s.id}
          className="animate-twinkle pointer-events-none absolute rounded-full bg-[#fce8c8]"
          style={{
            left: s.left,
            top: s.top,
            width: s.size,
            height: s.size,
            '--dur': s.dur,
            '--delay': s.delay,
            boxShadow: '0 0 8px rgba(245, 216, 168, 0.85)',
          }}
        />
      ))}

      {/* Breathing luminous star emblem */}
      <motion.div
        animate={{ y: ready ? -10 : 0, scale: ready ? 1.06 : 1 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="relative mb-7 flex h-24 w-24 items-center justify-center"
      >
        <div
          className="animate-pulse-halo absolute inset-0 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(247, 168, 196, 0.45) 0%, rgba(245, 216, 168, 0.16) 45%, transparent 72%)',
          }}
        />
        <motion.svg
          viewBox="0 0 64 64"
          className="relative h-14 w-14 drop-shadow-[0_0_20px_rgba(245,216,168,0.7)]"
          animate={{ rotate: [0, 8, -8, 0], scale: [0.95, 1.08, 0.95] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <defs>
            <linearGradient id="loadStarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff5e4" />
              <stop offset="55%" stopColor="#f7a8c4" />
              <stop offset="100%" stopColor="#f5d8a8" />
            </linearGradient>
          </defs>
          <path
            fill="url(#loadStarGrad)"
            d="M32 6 L36.8 25.2 L56 32 L36.8 38.8 L32 58 L27.2 38.8 L8 32 L27.2 25.2 Z"
          />
        </motion.svg>
      </motion.div>

      <AnimatePresence mode="wait">
        {!ready ? (
          <motion.div
            key="loading-state"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center"
          >
            <p className="font-handwritten text-gradient-rose text-2xl sm:text-3xl">
              {CONTENT.loading.caption}
            </p>

            {/* Delicate starlight progress filament */}
            <div className="relative mt-6 h-[2px] w-44 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="absolute inset-y-0 left-0 rounded-full"
                style={{
                  background: 'linear-gradient(90deg, #f7a8c4, #f5d8a8, #fff5e6)',
                  boxShadow: '0 0 12px rgba(245, 216, 168, 0.85)',
                }}
                initial={{ width: '6%' }}
                animate={{ width: `${Math.max(8, Math.min(100, progress))}%` }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="ready-state"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="flex max-w-sm flex-col items-center px-2"
          >
            <p className="font-handwritten text-gradient-rose text-glow-gold text-[30px] leading-snug sm:text-[36px]">
              {CONTENT.loading.readyTitle}
            </p>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="text-glow-soft mt-3 text-[19px] leading-relaxed font-light text-[#fff0ea]/88 sm:text-[21px]"
            >
              {CONTENT.loading.readySubtitle}
            </motion.p>

            <motion.button
              type="button"
              onClick={handleEnter}
              initial={{ opacity: 0, scale: 0.92, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 0.8, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="group relative mt-9 flex min-h-[50px] cursor-pointer items-center justify-center rounded-full border border-[#f6d9a8]/55 bg-white/[0.06] px-8 py-3 backdrop-blur-md transition-colors duration-300 hover:border-[#f6d9a8]/90 hover:bg-white/[0.11] focus:outline-none"
              style={{
                boxShadow:
                  '0 0 28px rgba(247, 168, 196, 0.25), inset 0 0 18px rgba(255, 232, 192, 0.08)',
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              {/* Soft breathing outer aura */}
              <motion.span
                aria-hidden="true"
                animate={{ opacity: [0.35, 0.8, 0.35], scale: [1, 1.06, 1] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute -inset-[3px] rounded-full border border-[#f7b2cd]/40"
              />
              <span className="font-handwritten relative text-[24px] tracking-wide text-[#fff4e6] sm:text-[26px]">
                {CONTENT.loading.readyButton}
              </span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
