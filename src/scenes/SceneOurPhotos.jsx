import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import { CONTENT } from '../content.js';
import { useParallax } from '../engine/useViewport.js';
import { audioEngine } from '../engine/audioEngine.js';

export default function SceneOurPhotos({ isPaused, onComplete, onMarkReady }) {
  const slides = CONTENT.ourPhotos.slides;
  const bgPhoto = CONTENT.media?.backgroundPhoto;
  const [index, setIndex] = useState(0);
  const [transitioning, setTransitioning] = useState(false); // reveals bg-holding-hands photo as bridge into Tomorrow!
  const swipeStartRef = useRef(null);
  const exitTimerRef = useRef(null);
  const parallax = useParallax(9);

  const onCompleteRef = useRef(onComplete);
  const onMarkReadyRef = useRef(onMarkReady);
  onCompleteRef.current = onComplete;
  onMarkReadyRef.current = onMarkReady;

  // Preload both portrait photos + bridge hands background smoothly
  useEffect(() => {
    [...slides.map((s) => s.src), bgPhoto].forEach((src) => {
      if (!src) return;
      const pre = new Image();
      pre.src = src;
    });
    return () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, [slides, bgPhoto]);

  const startBridgeTransition = () => {
    if (transitioning) return;
    setTransitioning(true);
    audioEngine.playSoftChime(587.33);
    exitTimerRef.current = setTimeout(() => {
      onCompleteRef.current?.();
    }, 3100);
  };

  // Soft ambient falling blush petals & golden motes
  const petals = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${(i * 23 + 6) % 92}%`,
        size: 8 + (i % 4) * 3,
        dur: `${9 + (i % 5) * 1.6}s`,
        delay: `${(i % 6) * 1.2}s`,
        dx: `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 3) * 14)}px`,
        rot: `${160 + (i % 4) * 65}deg`,
        tint: i % 3 === 0 ? '#ffe4ec' : i % 2 === 0 ? '#f7a8c4' : '#f5d8a8',
      })),
    []
  );

  // Automatic gentle cadence through both photos -> hands bridge transition -> Tomorrow
  useEffect(() => {
    if (isPaused || transitioning) return;
    if (index < slides.length - 1) {
      const t = setTimeout(() => {
        setIndex((i) => i + 1);
      }, 6400);
      return () => clearTimeout(t);
    } else {
      onMarkReadyRef.current?.();
      const t = setTimeout(() => {
        startBridgeTransition();
      }, 6600);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, isPaused, transitioning, slides.length]);

  const goPrev = () => {
    if (transitioning) return;
    audioEngine.playTap();
    setIndex((i) => Math.max(0, i - 1));
  };

  const goNext = () => {
    if (transitioning) return;
    audioEngine.playTap();
    if (index < slides.length - 1) {
      setIndex((i) => i + 1);
    } else {
      startBridgeTransition();
    }
  };

  const handleTouchStart = (e) => {
    swipeStartRef.current = e.touches?.[0]?.clientX ?? null;
  };
  const handleTouchEnd = (e) => {
    if (swipeStartRef.current === null || transitioning) return;
    const endX = e.changedTouches?.[0]?.clientX ?? swipeStartRef.current;
    const dx = endX - swipeStartRef.current;
    swipeStartRef.current = null;
    if (dx < -45) goNext();
    else if (dx > 45) goPrev();
  };

  const current = slides[Math.min(index, slides.length - 1)];

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-5 pt-16 pb-24"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Drifting soft petals framing the photos */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {petals.map((p) => (
          <span
            key={p.id}
            style={{
              left: p.left,
              width: p.size,
              height: p.size * 1.25,
              background: `radial-gradient(circle at 30% 30%, #fff2f6, ${p.tint})`,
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

      {/* BRIDGE TRANSITION: intertwined-hands background photo comes gracefully into crisp focus,
          then softly settles back into the background as Scene 5 ("Memory of Tomorrow") appears! */}
      <AnimatePresence>
        {transitioning && bgPhoto && (
          <motion.div
            key="hands-bridge"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 1, 0.85] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 3.0, times: [0, 0.28, 0.72, 1], ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-end overflow-hidden pb-28 text-center"
          >
            <motion.img
              src={bgPhoto}
              alt=""
              aria-hidden="true"
              initial={{ scale: 1.12, filter: 'blur(3px) brightness(0.7)' }}
              animate={{
                scale: [1.12, 1.02, 1.04],
                filter: ['blur(3px) brightness(0.7)', 'blur(0px) brightness(0.86)', 'blur(1.5px) brightness(0.6)'],
              }}
              transition={{ duration: 3.0, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(10,4,22,0.22) 0%, rgba(14,6,28,0.18) 45%, rgba(10,4,22,0.74) 100%)',
              }}
            />
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: [0, 1, 1, 0], y: [18, 0, 0, -10] }}
              transition={{ duration: 2.8, times: [0, 0.24, 0.76, 1], ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 max-w-sm px-6"
            >
              <Heart className="mx-auto mb-3 h-5 w-5 fill-[#f7a8c4] text-[#f7a8c4] drop-shadow-[0_0_12px_rgba(247,168,196,0.9)]" />
              <p className="font-handwritten text-gradient-rose text-glow-gold text-[32px] leading-snug sm:text-[38px]">
                Aur ab… aane wale kal ke kuch khwab.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Photo Showcase (gently fades down as the hands photo rises to bridge forward) */}
      <motion.div
        animate={{ opacity: transitioning ? 0 : 1, scale: transitioning ? 0.94 : 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex w-full max-w-[360px] flex-col items-center sm:max-w-[390px]"
      >
        <div className="mb-4 text-center">
          <p className="text-[11px] tracking-[0.24em] text-[#f5d8a8]/80 uppercase">
            {current.eyebrow}
          </p>
          <h2 className="font-handwritten text-gradient-rose text-glow-soft mt-1 text-3xl sm:text-4xl">
            {CONTENT.ourPhotos.heading}
          </h2>
        </div>

        {/* Illuminated Rose-Gold Glass Portrait Frame */}
        <div
          className="relative w-full"
          style={{
            transform: `perspective(1000px) rotateY(${parallax.x * 0.35}deg) rotateX(${-parallax.y * 0.3}deg)`,
            transition: 'transform 0.25s ease-out',
          }}
        >
          <div
            className="animate-pulse-halo pointer-events-none absolute -inset-4 rounded-[36px]"
            style={{
              background:
                'radial-gradient(circle, rgba(247, 168, 196, 0.28) 0%, rgba(245, 216, 168, 0.14) 50%, transparent 74%)',
            }}
          />

          <div className="relative aspect-[3/4] max-h-[54dvh] w-full overflow-hidden rounded-[28px] border border-[#f5d8a8]/45 bg-[#120722] p-1.5 shadow-[0_26px_70px_rgba(4,1,14,0.75),0_0_38px_rgba(247,168,196,0.18)] backdrop-blur-md">
            <div className="relative h-full w-full overflow-hidden rounded-[22px]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={current.src}
                  src={current.src}
                  alt={current.caption}
                  initial={{ opacity: 0, scale: 1.06 }}
                  animate={{ opacity: 1, scale: 1.0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full w-full object-cover object-top"
                  draggable={false}
                />
              </AnimatePresence>

              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(16,6,30,0.18) 0%, transparent 22%, transparent 76%, rgba(16,6,30,0.48) 100%)',
                }}
              />

              <div className="glass-pill pointer-events-none absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full">
                <Heart className="h-3.5 w-3.5 fill-[#f7a8c4] text-[#f7a8c4]" />
              </div>

            </div>
          </div>
        </div>

        {/* Poetic caption */}
        <div className="mt-5 flex min-h-[60px] items-center justify-center text-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={`cap-${index}`}
              initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
              transition={{ duration: 0.7 }}
              className="font-handwritten text-gradient-rose text-glow-soft text-[26px] leading-snug sm:text-[30px]"
            >
              {current.caption}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Controls & dot indicator */}
        <div className="mt-3 flex w-full items-center justify-between px-1">
          <button
            type="button"
            onClick={goPrev}
            disabled={index === 0}
            aria-label="Previous photo"
            className="glass-pill flex h-[44px] w-[44px] items-center justify-center rounded-full text-[#fdf4f0] transition disabled:opacity-30 active:scale-95"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Photo ${idx + 1}`}
                onClick={() => setIndex(idx)}
                className="flex h-6 items-center justify-center px-1"
              >
                <span
                  className="block rounded-full transition-all duration-400"
                  style={{
                    width: idx === index ? 20 : 7,
                    height: 7,
                    background:
                      idx === index
                        ? 'linear-gradient(90deg, #f7a8c4, #f5d8a8)'
                        : 'rgba(255, 240, 232, 0.3)',
                    boxShadow: idx === index ? '0 0 10px rgba(245, 216, 168, 0.75)' : 'none',
                  }}
                />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={goNext}
            aria-label={index === slides.length - 1 ? 'Continue to next scene' : 'Next photo'}
            className="glass-pill flex h-[44px] w-[44px] items-center justify-center rounded-full text-[#fdf4f0] transition active:scale-95"
          >
            {index === slides.length - 1 ? (
              <ArrowRight className="h-5 w-5 text-[#f5d8a8]" />
            ) : (
              <ChevronRight className="h-5 w-5" />
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
