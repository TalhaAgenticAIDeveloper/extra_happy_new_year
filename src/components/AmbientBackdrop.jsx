import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { CONTENT } from '../content.js';

/**
 * Shared atmospheric backdrop whose palette morphs smoothly from scene to scene,
 * keeping the real intertwined-hands photo clearly yet tastefully visible behind
 * EVERY scene while preserving crisp text contrast everywhere.
 */
const SCENE_GRADIENTS = [
  // 0: Opening
  'radial-gradient(circle at 78% 18%, rgba(245, 216, 168, 0.14), transparent 36%), radial-gradient(circle at 30% 60%, rgba(74, 34, 114, 0.24), transparent 55%), linear-gradient(180deg, rgba(6,2,16,0.68) 0%, rgba(12,5,28,0.56) 58%, rgba(14,5,30,0.72) 100%)',
  // 1: Universe of Love
  'radial-gradient(circle at 50% 44%, rgba(217, 107, 152, 0.22), transparent 46%), radial-gradient(circle at 18% 22%, rgba(92, 42, 138, 0.28), transparent 52%), linear-gradient(180deg, rgba(9,4,24,0.58) 0%, rgba(26,11,52,0.46) 54%, rgba(12,4,26,0.62) 100%)',
  // 2: Letter
  'radial-gradient(circle at 50% 50%, rgba(235, 145, 162, 0.18), transparent 50%), linear-gradient(180deg, rgba(16,6,30,0.58) 0%, rgba(40,16,54,0.46) 52%, rgba(20,7,32,0.64) 100%)',
  // 3: Promises
  'radial-gradient(circle at 76% 16%, rgba(245, 232, 205, 0.18), transparent 34%), radial-gradient(circle at 50% 88%, rgba(78, 52, 128, 0.34), transparent 52%), linear-gradient(180deg, rgba(9,6,26,0.58) 0%, rgba(23,16,54,0.48) 52%, rgba(18,16,40,0.66) 100%)',
  // 4: Hum Dono (Our Photos)
  'radial-gradient(circle at 50% 44%, rgba(247, 168, 196, 0.2), transparent 48%), linear-gradient(180deg, rgba(14,5,28,0.56) 0%, rgba(38,14,54,0.44) 54%, rgba(18,7,32,0.62) 100%)',
  // 5: Future Moments
  'radial-gradient(circle at 50% 78%, rgba(245, 186, 168, 0.16), transparent 48%), linear-gradient(180deg, rgba(12,6,28,0.58) 0%, rgba(32,14,54,0.48) 56%, rgba(26,14,42,0.64) 100%)',
  // 6: Jar of Little Notes
  'radial-gradient(circle at 50% 54%, rgba(245, 208, 144, 0.18), transparent 46%), linear-gradient(180deg, rgba(14,5,30,0.58) 0%, rgba(34,14,52,0.46) 55%, rgba(20,7,34,0.64) 100%)',
  // 7: Fireworks
  'radial-gradient(circle at 50% 28%, rgba(108, 46, 148, 0.18), transparent 48%), linear-gradient(180deg, rgba(5,2,16,0.62) 0%, rgba(16,7,36,0.5) 58%, rgba(22,10,38,0.68) 100%)',
  // 8: Final Letter
  'radial-gradient(circle at 50% 42%, rgba(247, 168, 196, 0.24), transparent 48%), linear-gradient(180deg, rgba(20,7,36,0.58) 0%, rgba(48,20,66,0.46) 50%, rgba(28,11,44,0.64) 100%)',
];

export default function AmbientBackdrop({ sceneIndex }) {
  const bgPhoto = CONTENT.media?.backgroundPhoto;
  const stars = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        id: i,
        left: `${(i * 37.3 + 9) % 98 + 1}%`,
        top: `${(i * 61.7 + 5) % 96 + 2}%`,
        size: i % 5 === 0 ? 2.4 : i % 3 === 0 ? 1.8 : 1.1,
        dur: `${3 + (i % 6) * 0.9}s`,
        delay: `${(i % 8) * 0.45}s`,
        tint: i % 4 === 0 ? '#f7b7d0' : i % 3 === 0 ? '#f5d8a8' : '#fff7ee',
      })),
    []
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#070312]">
      {/* Background photo appears ONLY after Scene 1 (scenes 2..9), never during loading or opening */}
      {bgPhoto && sceneIndex > 0 && (
        <img
          src={bgPhoto}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-105 object-cover object-center transition-opacity duration-1000"
          style={{
            opacity: sceneIndex === 7 ? 0.46 : 0.62,
            filter: 'blur(1.2px) saturate(1.04) brightness(0.88)',
          }}
        />
      )}

      {/* Balanced translucent midnight-purple / rose-gold scrim keeping foreground crisp */}
      {SCENE_GRADIENTS.map((bg, idx) => (
        <motion.div
          key={idx}
          initial={false}
          animate={{ opacity: idx === sceneIndex ? 1 : 0 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0"
          style={{ background: bg }}
        />
      ))}

      {/* Subtle persistent twinkle layer */}
      <div
        className="absolute inset-0 transition-opacity duration-1000"
        style={{ opacity: sceneIndex === 0 ? 0.38 : 0.72 }}
      >
        {stars.map((s) => (
          <span
            key={s.id}
            className="animate-twinkle absolute rounded-full"
            style={{
              left: s.left,
              top: s.top,
              width: s.size,
              height: s.size,
              backgroundColor: s.tint,
              '--dur': s.dur,
              '--delay': s.delay,
              boxShadow: s.size > 2 ? `0 0 6px ${s.tint}` : undefined,
            }}
          />
        ))}
      </div>

      {/* Delicate edge vignette for cinematic readability without hiding center photo */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, transparent 38%, rgba(6, 2, 16, 0.56) 100%)',
        }}
      />
    </div>
  );
}
