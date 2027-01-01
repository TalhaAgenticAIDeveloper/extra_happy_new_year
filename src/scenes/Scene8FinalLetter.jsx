import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, RotateCcw, Grid2x2 } from 'lucide-react';
import { CONTENT } from '../content.js';
import { audioEngine } from '../engine/audioEngine.js';
import { PenLetterWriter } from './Scene3Letter.jsx';

export default function Scene8FinalLetter({
  isPaused,
  onReplay,
  onOpenPicker,
}) {
  const [typingDone, setTypingDone] = useState(false);
  const scrollRef = useRef(null);

  // Play writing_sound.mp3 alongside theme.mp3 ONLY while the final letter is writing
  useEffect(() => {
    if (typingDone) {
      audioEngine.stopWritingSound(420);
      return;
    }
    audioEngine.playWritingSound();
    return () => {
      audioEngine.stopWritingSound(420);
    };
  }, [typingDone]);

  // Gently fade out and stop theme.mp3 once the entire experience finishes!
  useEffect(() => {
    if (!typingDone) return;
    const t = setTimeout(() => {
      audioEngine.stopMusicSmoothly(2600);
    }, 3200);
    return () => clearTimeout(t);
  }, [typingDone]);

  const petals = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        left: `${(i * 21 + 5) % 94}%`,
        size: 9 + (i % 4) * 3.5,
        dur: `${9 + (i % 5) * 1.8}s`,
        delay: `${(i % 7) * 1.1}s`,
        dx: `${(i % 2 === 0 ? 1 : -1) * (20 + (i % 3) * 18)}px`,
        rot: `${180 + (i % 4) * 70}deg`,
      })),
    []
  );

  const handleTypingProgress = () => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollHeight > el.clientHeight) {
      el.scrollTop = el.scrollHeight;
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-4 pt-16 pb-20">
      {/* Drifting blush petals */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {petals.map((p) => (
          <span
            key={p.id}
            style={{
              left: p.left,
              width: p.size,
              height: p.size * 1.2,
              background: 'radial-gradient(circle at 30% 30%, #fff0f4, #f5a0be)',
              borderRadius: '65% 35% 65% 35%',
              '--dx': p.dx,
              '--rot': p.rot,
              animation: `driftPetal ${p.dur} linear ${p.delay} infinite`,
              opacity: 0,
            }}
            className="absolute top-0"
          />
        ))}
      </div>

      {/* Central glowing glass heart behind the final letter */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 z-0 -translate-x-1/2 -translate-y-1/2">
        <div
          className="animate-pulse-halo h-[320px] w-[320px] rounded-full sm:h-[420px] sm:w-[420px]"
          style={{
            background:
              'radial-gradient(circle, rgba(247, 168, 196, 0.28) 0%, rgba(245, 216, 168, 0.14) 44%, transparent 72%)',
          }}
        />
        <svg
          viewBox="0 0 120 110"
          className="animate-float-slow absolute top-1/2 left-1/2 h-[220px] w-[240px] -translate-x-1/2 -translate-y-1/2 opacity-30 sm:h-[260px] sm:w-[280px]"
        >
          <defs>
            <linearGradient id="glassHeartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff4f8" stopOpacity="0.6" />
              <stop offset="50%" stopColor="#f7a8c4" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#f5d8a8" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <path
            fill="url(#glassHeartGrad)"
            stroke="rgba(255,244,232,0.5)"
            strokeWidth="1.2"
            d="M60 98 C60 98 10 68 10 34 C10 18 22 7 36 7 C46 7 54 13 60 22 C66 13 74 7 84 7 C98 7 110 18 110 34 C110 68 60 98 60 98 Z"
          />
        </svg>
      </div>

      {/* Scrollable serene finale stack */}
      <div
        ref={scrollRef}
        className="soft-scroll relative z-10 flex max-h-[78dvh] w-full max-w-[440px] flex-col items-center gap-5 px-1 pb-4"
      >
        {/* Final handwritten letter — zero touch-to-skip interference while writing */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9 }}
          className="glass-panel w-full rounded-3xl px-6 py-7 sm:px-8"
        >
          <div className="mb-3 flex items-center justify-center opacity-75">
            <span className="h-px w-8 bg-[#f5d8a8]/60" />
            <Heart className="mx-2.5 h-4 w-4 fill-[#f7a8c4] text-[#f7a8c4]" />
            <span className="h-px w-8 bg-[#f5d8a8]/60" />
          </div>

          <p className="font-handwritten pr-3 pb-2 text-[24px] leading-[1.68] text-[#fff3ee] sm:text-[26px]">
            <PenLetterWriter
              text={CONTENT.scene8.letter}
              speedMs={38}
              active={true}
              paused={isPaused}
              onDark={true}
              onProgress={handleTypingProgress}
              onComplete={() => setTypingDone(true)}
            />
          </p>

          {typingDone && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="mt-5 text-center"
            >
              <p className="font-handwritten text-glow-gold text-3xl text-[#f5d8a8]">
                — {CONTENT.scene8.signature}
              </p>
              <p className="text-gradient-rose text-glow-soft mt-4 text-[19px] font-medium sm:text-[21px]">
                {CONTENT.scene8.closingLine}
              </p>
            </motion.div>
          )}
        </motion.div>

        {/* Replay & Scene Picker footer controls */}
        {typingDone && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="flex flex-wrap items-center justify-center gap-3 pt-1"
          >
            <button
              type="button"
              onClick={onReplay}
              className="glass-pill flex min-h-[46px] items-center gap-2 rounded-full px-5 text-sm text-[#fff6f0] transition hover:border-[#f5d8a8]/50 active:scale-95"
            >
              <RotateCcw className="h-4 w-4 text-[#f5d8a8]" />
              <span>{CONTENT.scene8.replayButton}</span>
            </button>

            <button
              type="button"
              onClick={onOpenPicker}
              className="glass-pill flex min-h-[46px] items-center gap-2 rounded-full px-5 text-sm text-[#fff6f0] transition hover:border-[#f5d8a8]/50 active:scale-95"
            >
              <Grid2x2 className="h-4 w-4 text-[#f7a8c4]" />
              <span>{CONTENT.scene8.scenesButton}</span>
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
