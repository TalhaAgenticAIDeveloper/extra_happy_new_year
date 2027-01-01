import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CONTENT, TOTAL_HIDDEN_STARS } from '../content.js';

/**
 * Tiny secret golden star tucked subtly inside scenes 1, 2, and 4.
 * Finding all 3 unlocks the secret note inside Scene 6 (Jar of Little Notes).
 */
export default function HiddenStar({ starId, collected, onCollect, style, collectedCount = 0 }) {
  const [justFound, setJustFound] = useState(false);

  if (!CONTENT.features.enableHiddenStars) return null;
  if (collected && !justFound) return null;

  const handleTap = (e) => {
    e.stopPropagation();
    if (collected) return;
    setJustFound(true);
    onCollect(starId);
    setTimeout(() => setJustFound(false), 1800);
  };

  return (
    <div style={style} className="pointer-events-auto absolute z-20">
      <AnimatePresence mode="wait">
        {justFound ? (
          <motion.div
            key="found-toast"
            initial={{ opacity: 0, scale: 0.7, y: 0 }}
            animate={{ opacity: 1, scale: 1.05, y: -24 }}
            exit={{ opacity: 0, y: -42 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="glass-pill whitespace-nowrap rounded-full px-3 py-1 text-xs tracking-wider text-[#ffe9ae]"
          >
            ✦ {Math.min(TOTAL_HIDDEN_STARS, collectedCount)}/{TOTAL_HIDDEN_STARS} golden star
          </motion.div>
        ) : (
          <motion.button
            key="hidden-star"
            type="button"
            onClick={handleTap}
            aria-label="A tiny golden star"
            initial={{ opacity: 0 }}
            animate={{
              opacity: [0.38, 0.92, 0.45],
              scale: [0.9, 1.15, 0.92],
              rotate: [0, 12, -8, 0],
            }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
            className="flex h-[44px] w-[44px] items-center justify-center rounded-full focus:outline-none"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 drop-shadow-[0_0_10px_rgba(255,214,112,0.95)]"
            >
              <path
                fill="#ffd86b"
                d="M12 1.8 L14.4 9.2 L22.2 12 L14.4 14.8 L12 22.2 L9.6 14.8 L1.8 12 L9.6 9.2 Z"
              />
            </svg>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
