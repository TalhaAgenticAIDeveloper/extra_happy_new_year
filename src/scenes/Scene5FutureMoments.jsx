import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { CONTENT } from '../content.js';
import { useParallax } from '../engine/useViewport.js';
import { audioEngine } from '../engine/audioEngine.js';

/**
 * Subtle living atmospheric overlays placed gently over each painted artwork
 * so every frame breathes like a real animated romantic film.
 */
function AtmosphericOverlay({ id }) {
  switch (id) {
    case 'stars':
      return (
        <svg viewBox="0 0 360 270" className="pointer-events-none absolute inset-0 h-full w-full">
          {[[48, 42], [116, 26], [192, 54], [296, 36], [84, 96], [248, 86]].map(([x, y], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={i % 2 === 0 ? 1.8 : 1.2}
              fill="#fff6dc"
              className="animate-twinkle"
              style={{ '--dur': `${2.4 + i * 0.35}s`, '--delay': `${i * 0.3}s` }}
            />
          ))}
          <motion.line
            x1="54"
            y1="44"
            x2="120"
            y2="72"
            stroke="#ffe8be"
            strokeWidth="1.4"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: [0, 1, 0], opacity: [0, 0.85, 0], x: [0, 50, 74], y: [0, 22, 32] }}
            transition={{ duration: 3.4, repeat: Infinity, repeatDelay: 2.6 }}
          />
        </svg>
      );

    case 'rain':
      return (
        <svg viewBox="0 0 360 270" className="pointer-events-none absolute inset-0 h-full w-full">
          {Array.from({ length: 18 }, (_, i) => (
            <line
              key={i}
              x1={76 + ((i * 19) % 208)}
              y1={-12}
              x2={68 + ((i * 19) % 208)}
              y2={18}
              stroke="#e9ddff"
              strokeWidth="1.05"
              strokeLinecap="round"
              opacity="0.34"
              style={{
                animation: `rainFall ${1.15 + (i % 4) * 0.22}s linear ${(i % 6) * 0.2}s infinite`,
              }}
            />
          ))}
          <circle
            cx="294"
            cy="218"
            r="26"
            fill="#ffd28a"
            opacity="0.16"
            className="animate-pulse-halo"
          />
        </svg>
      );

    case 'tea':
      return (
        <svg viewBox="0 0 360 270" className="pointer-events-none absolute inset-0 h-full w-full">
          <path
            d="M118 164 Q112 146 122 132 T116 106"
            stroke="#fff5eb"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
            opacity="0.42"
            style={{ animation: 'steamRise 3.2s ease-in-out infinite' }}
          />
          <path
            d="M148 168 Q154 150 144 134 T150 108"
            stroke="#fff5eb"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
            opacity="0.42"
            style={{ animation: 'steamRise 3.6s ease-in-out 0.9s infinite' }}
          />
          {[[62, 42], [116, 28], [186, 46], [244, 34], [308, 48]].map(([x, y], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r="3.2"
              fill="#fff1c2"
              className="animate-twinkle"
              style={{ '--dur': `${2.6 + i * 0.3}s`, '--delay': `${i * 0.25}s`, opacity: 0.55 }}
            />
          ))}
        </svg>
      );

    case 'laughter':
      return (
        <svg viewBox="0 0 360 270" className="pointer-events-none absolute inset-0 h-full w-full">
          {[
            { x: 74, y: 86, delay: 0 },
            { x: 288, y: 78, delay: 0.7 },
            { x: 184, y: 42, delay: 1.2 },
            { x: 112, y: 146, delay: 0.4 },
            { x: 260, y: 148, delay: 1.5 },
          ].map((s, idx) => (
            <motion.circle
              key={idx}
              cx={s.x}
              cy={s.y}
              r={idx % 2 === 0 ? 2.8 : 2.1}
              fill={idx % 2 === 0 ? '#ffe7b3' : '#f9b2cd'}
              animate={{ y: [0, -14, 0], opacity: [0.22, 0.85, 0.22] }}
              transition={{ duration: 3.1 + idx * 0.3, repeat: Infinity, delay: s.delay }}
            />
          ))}
        </svg>
      );

    case 'travel':
      return (
        <svg viewBox="0 0 360 270" className="pointer-events-none absolute inset-0 h-full w-full">
          <motion.ellipse
            cx="104"
            cy="158"
            rx="62"
            ry="14"
            fill="#ffe8e2"
            opacity="0.16"
            animate={{ x: [-12, 22, -12] }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.ellipse
            cx="248"
            cy="132"
            rx="54"
            ry="12"
            fill="#f5d8a8"
            opacity="0.12"
            animate={{ x: [14, -20, 14] }}
            transition={{ duration: 11.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        </svg>
      );

    case 'newyears':
    default:
      return (
        <svg viewBox="0 0 360 270" className="pointer-events-none absolute inset-0 h-full w-full">
          {[[76, 54], [148, 38], [212, 46], [286, 58], [112, 108], [254, 102]].map(([x, y], i) => (
            <motion.circle
              key={i}
              cx={x}
              cy={y}
              r={i % 2 === 0 ? 2.4 : 1.7}
              fill={i % 3 === 0 ? '#ffd8ec' : '#ffe8b5'}
              animate={{ opacity: [0.15, 0.92, 0.15], scale: [0.7, 1.4, 0.7] }}
              transition={{ duration: 2.2 + i * 0.25, repeat: Infinity, delay: i * 0.35 }}
              style={{ transformOrigin: `${x}px ${y}px` }}
            />
          ))}
        </svg>
      );
  }
}

export default function Scene5FutureMoments({ isPaused, onComplete, onMarkReady }) {
  const moments = CONTENT.scene5.moments;
  const [index, setIndex] = useState(0); // 0..5 dioramas, 6 = ending quote
  const [showHint, setShowHint] = useState(false);
  const [imgFailed, setImgFailed] = useState({});
  const swipeStartRef = useRef(null);
  const parallax = useParallax(10);

  const isEnding = index >= moments.length;
  const onCompleteRef = useRef(onComplete);
  const onMarkReadyRef = useRef(onMarkReady);
  onCompleteRef.current = onComplete;
  onMarkReadyRef.current = onMarkReady;

  // Preload all 6 moment images so transitions are instant & flicker-free
  useEffect(() => {
    moments.forEach((m) => {
      if (!m.image) return;
      const pre = new Image();
      pre.src = m.image;
    });
  }, [moments]);

  useEffect(() => {
    if (isPaused) return;
    if (isEnding) {
      onMarkReadyRef.current?.();
      const t = setTimeout(() => onCompleteRef.current?.(), 8500);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setIndex((i) => i + 1), 6800);
    return () => clearTimeout(t);
  }, [index, isPaused, isEnding]);

  useEffect(() => {
    if (isPaused || isEnding) return;
    const t = setTimeout(() => setShowHint(true), CONTENT.features.hintDelaySeconds * 1000);
    return () => clearTimeout(t);
  }, [isPaused, isEnding]);

  const goPrev = () => {
    setShowHint(false);
    audioEngine.playTap();
    setIndex((i) => Math.max(0, i - 1));
  };

  const goNext = () => {
    setShowHint(false);
    audioEngine.playTap();
    if (index < moments.length) {
      setIndex((i) => i + 1);
    } else {
      onComplete?.();
    }
  };

  const handleTouchStart = (e) => {
    swipeStartRef.current = e.touches?.[0]?.clientX ?? null;
  };
  const handleTouchEnd = (e) => {
    if (swipeStartRef.current === null || isEnding) return;
    const endX = e.changedTouches?.[0]?.clientX ?? swipeStartRef.current;
    const dx = endX - swipeStartRef.current;
    swipeStartRef.current = null;
    if (dx < -45) goNext();
    else if (dx > 45) goPrev();
  };

  const current = moments[Math.min(index, moments.length - 1)];
  const showImage = Boolean(current.image && !imgFailed[current.id]);

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-5 pt-16 pb-24"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="relative z-10 flex w-full max-w-md flex-col items-center">
        <div className="mb-4 text-center">
          <p className="text-[11px] tracking-[0.22em] text-[#f5d8a8]/75 uppercase">
            {CONTENT.scene5.badge}
          </p>
          <h2 className="font-handwritten text-gradient-rose mt-1 text-3xl sm:text-4xl">
            {CONTENT.scene5.heading}
          </h2>
        </div>

        <AnimatePresence mode="wait">
          {!isEnding ? (
            <motion.div
              key={current.id}
              initial={{ opacity: 0, x: 34, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -34, scale: 0.96 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              onClick={goNext}
              className="flex w-full cursor-pointer flex-col items-center"
            >
              {/* Luminous 4:3 painted diorama frame with Ken Burns + 3D parallax */}
              <div
                className="relative aspect-[4/3] w-full overflow-hidden rounded-[28px] border border-[#f5d8a8]/35 bg-[#160a2c] shadow-[0_24px_60px_rgba(5,1,16,0.7),0_0_40px_rgba(247,168,196,0.2)]"
                style={{
                  transform: `perspective(900px) rotateY(${parallax.x * 0.35}deg) rotateX(${-parallax.y * 0.35}deg)`,
                  transition: 'transform 0.25s ease-out',
                }}
              >
                {showImage && (
                  <motion.img
                    key={`img-${current.id}`}
                    src={current.image}
                    alt={current.title}
                    onError={() =>
                      setImgFailed((prev) => ({ ...prev, [current.id]: true }))
                    }
                    initial={{ scale: 1.04 }}
                    animate={{ scale: 1.12, x: parallax.x * 0.5, y: parallax.y * 0.4 }}
                    transition={{
                      scale: { duration: 7.5, ease: 'easeOut' },
                      x: { duration: 0.3, ease: 'easeOut' },
                      y: { duration: 0.3, ease: 'easeOut' },
                    }}
                    className="h-full w-full object-cover"
                    draggable={false}
                  />
                )}

                {/* Delicate rose-velvet vignette rim so edges melt into the night sky */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(16,6,30,0.24) 0%, transparent 26%, transparent 72%, rgba(16,6,30,0.48) 100%)',
                  }}
                />

                {/* Live animated atmosphere layered over the painting */}
                <AtmosphericOverlay id={current.id} />

              </div>

              {/* Moment caption */}
              <div className="mt-5 text-center">
                <h3 className="text-glow-soft text-[22px] font-medium text-[#fff6f0] sm:text-[25px]">
                  {current.title}
                </h3>
                <p className="mt-1.5 text-[16px] text-[#f7dde7]/80 sm:text-[17px]">
                  {current.caption}
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="ending-quote"
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="glass-panel flex w-full flex-col items-center rounded-3xl px-7 py-10 text-center"
            >
              <Sparkles className="mb-4 h-6 w-6 text-[#f5d8a8] drop-shadow-[0_0_12px_rgba(245,216,168,0.85)]" />
              <p className="font-handwritten text-gradient-rose text-[30px] leading-snug sm:text-[36px]">
                {CONTENT.scene5.endingLine}
              </p>
              <button
                type="button"
                onClick={() => onComplete?.()}
                className="glow-btn mt-7 flex min-h-[48px] items-center gap-2 rounded-full px-6 text-[16px] text-[#fff8f0]"
              >
                <span>{CONTENT.scene5.continueLabel}</span>
                <ArrowRight className="h-4 w-4 text-[#f5d8a8]" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Minimal pagination + left/right diorama arrows */}
        {!isEnding && (
          <div className="mt-5 flex w-full items-center justify-between px-1">
            <button
              type="button"
              onClick={goPrev}
              disabled={index === 0}
              aria-label="Previous future moment"
              className="glass-pill flex h-[44px] w-[44px] items-center justify-center rounded-full text-[#fdf4f0] transition disabled:opacity-30 active:scale-95"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2">
              {moments.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  aria-label={`Moment ${idx + 1}`}
                  onClick={() => setIndex(idx)}
                  className="flex h-6 items-center justify-center px-0.5"
                >
                  <span
                    className="block rounded-full transition-all duration-300"
                    style={{
                      width: idx === index ? 18 : 6,
                      height: 6,
                      background:
                        idx === index
                          ? 'linear-gradient(90deg, #f7a8c4, #f5d8a8)'
                          : 'rgba(255, 240, 232, 0.28)',
                    }}
                  />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next future moment"
              className="glass-pill flex h-[44px] w-[44px] items-center justify-center rounded-full text-[#fdf4f0] transition active:scale-95"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        )}

        <div className="mt-3 h-5 text-center">
          {showHint && !isEnding && (
            <p className="text-xs tracking-[0.14em] text-[#f5d8a8]/75">
              {CONTENT.scene5.hint}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
