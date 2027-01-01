import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Sparkles, RotateCcw } from 'lucide-react';
import { CONTENT, TOTAL_HIDDEN_STARS } from '../content.js';

export default function ScenePickerModal({
  open,
  currentIndex,
  collectedStarsCount,
  onClose,
  onSelect,
  onReplay,
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="picker-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060212]/78 px-4 py-6 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel flex max-h-[84dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-[11px] tracking-[0.2em] text-[#f5d8a8]/80 uppercase">
                  Constellation Map
                </p>
                <h2 className="font-handwritten text-gradient-rose text-2xl">
                  Our Little Chapters
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close scene menu"
                className="flex h-[44px] w-[44px] items-center justify-center rounded-full text-[#fdf4f0]/80 transition hover:bg-white/10 active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="soft-scroll flex-1 space-y-2 p-4">
              {CONTENT.scenes.map((scene, idx) => {
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => {
                      onSelect(idx);
                      onClose();
                    }}
                    className={`flex min-h-[52px] w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition active:scale-[0.98] ${
                      isCurrent
                        ? 'border-[#f5d8a8]/60 bg-[#e879a8]/18 text-[#fff7ee]'
                        : 'border-white/10 bg-white/[0.03] text-[#fdf4f0]/82 hover:border-[#f5d8a8]/35 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-full text-xs tabular-nums"
                        style={{
                          background: isCurrent
                            ? 'rgba(245, 216, 168, 0.25)'
                            : 'rgba(255, 255, 255, 0.06)',
                          color: isCurrent ? '#fff3d6' : '#f5d8a8',
                        }}
                      >
                        {idx + 1}
                      </span>
                      <span className="text-[17px] leading-tight">{scene.title}</span>
                    </div>
                    {isCurrent && (
                      <span className="h-2 w-2 rounded-full bg-[#f5d8a8] shadow-[0_0_10px_#f5d8a8]" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-white/10 px-5 py-3.5">
              {CONTENT.features.enableHiddenStars ? (
                <div className="flex items-center gap-1.5 text-xs tracking-wider text-[#f5d8a8]/85">
                  <Sparkles className="h-3.5 w-3.5 text-[#fde6a6]" />
                  <span>
                    {collectedStarsCount}/{TOTAL_HIDDEN_STARS} secret stars
                  </span>
                </div>
              ) : (
                <span />
              )}

              <button
                type="button"
                onClick={() => {
                  onReplay?.();
                  onClose();
                }}
                className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#f5d8a8]/30 px-3.5 text-xs tracking-[0.12em] text-[#fdf4f0] uppercase transition hover:bg-white/10 active:scale-95"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
