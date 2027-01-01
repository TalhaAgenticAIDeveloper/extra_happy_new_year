import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Heart } from 'lucide-react';
import { CONTENT } from '../content.js';
import { getCappedDpr, prefersReducedMotion } from '../engine/devicePerf.js';
import { useTabVisible } from '../engine/useViewport.js';
import { audioEngine } from '../engine/audioEngine.js';
import HiddenStar from '../components/HiddenStar.jsx';

const FLOWER_SPOTS = [
  { x: '13%', y: '75%', scale: 0.92, hue: '#f7a8c4' },
  { x: '28%', y: '81%', scale: 1.04, hue: '#f5d8a8' },
  { x: '44%', y: '76%', scale: 0.88, hue: '#f49abb' },
  { x: '58%', y: '82%', scale: 1.02, hue: '#f9bfd4' },
  { x: '73%', y: '76%', scale: 0.96, hue: '#f5c79e' },
  { x: '87%', y: '80%', scale: 1.08, hue: '#f7a8c4' },
];

function BloomingFlower({ x, y, scale, hue, bloomed }) {
  return (
    <div
      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
      style={{ left: x, top: y, transform: `translate(-50%, -50%) scale(${scale})` }}
    >
      {/* Stem & leaves */}
      <svg viewBox="0 0 60 80" className="h-20 w-16 overflow-visible">
        <motion.path
          d="M30 78 Q28 56 30 34"
          stroke="#6b5c8c"
          strokeWidth="2.4"
          fill="none"
          strokeLinecap="round"
          initial={{ pathLength: 0.2, opacity: 0.4 }}
          animate={{ pathLength: bloomed ? 1 : 0.35, opacity: bloomed ? 0.95 : 0.45 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
        <motion.path
          d="M29 62 Q16 58 14 48 Q26 50 29 62 Z"
          fill="#554275"
          animate={{ opacity: bloomed ? 0.9 : 0.3, scale: bloomed ? 1 : 0.6 }}
          transition={{ duration: 0.8 }}
        />
        <motion.path
          d="M31 58 Q44 54 46 44 Q34 46 31 58 Z"
          fill="#634b86"
          animate={{ opacity: bloomed ? 0.9 : 0.3, scale: bloomed ? 1 : 0.6 }}
          transition={{ duration: 0.8 }}
        />

        {/* Radiant bloom petals */}
        <motion.g
          style={{ transformOrigin: '30px 30px' }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{
            scale: bloomed ? 1 : 0.14,
            opacity: bloomed ? 1 : 0.2,
            rotate: bloomed ? 0 : -20,
          }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        >
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx="30"
              cy="19"
              rx="6.2"
              ry="11"
              fill={hue}
              opacity="0.88"
              transform={`rotate(${deg} 30 30)`}
              style={{
                filter: bloomed ? `drop-shadow(0 0 8px ${hue})` : 'none',
              }}
            />
          ))}
          <circle
            cx="30"
            cy="30"
            r="5.2"
            fill="#fff4cf"
            style={{ filter: bloomed ? 'drop-shadow(0 0 10px #ffd98a)' : 'none' }}
          />
        </motion.g>
      </svg>
    </div>
  );
}

export default function Scene4Promises({
  isPaused,
  onComplete,
  onMarkReady,
  collectedStars,
  onCollectStar,
}) {
  const promises = CONTENT.scene4.promises;
  const [revealedCount, setRevealedCount] = useState(1); // start with promise 1 blooming immediately
  const [transitioning, setTransitioning] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const canvasRef = useRef(null);
  const burstsRef = useRef([]);
  const tabVisible = useTabVisible();
  const reduced = prefersReducedMotion();

  const spawnHeartBurst = (originX, originY) => {
    const cx = originX ?? window.innerWidth / 2;
    const cy = originY ?? window.innerHeight * 0.42;
    const count = reduced ? 16 : 38;
    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)
      );
      burstsRef.current.push({
        x: cx,
        y: cy,
        vx: (hx / 16) * (2.4 + Math.random() * 1.4),
        vy: (hy / 16) * (2.4 + Math.random() * 1.4),
        life: 1,
        decay: 0.012 + Math.random() * 0.008,
        size: 1.8 + Math.random() * 2.2,
        color: i % 3 === 0 ? '#ffe1a6' : i % 2 === 0 ? '#f7a8c4' : '#ff8fb8',
      });
    }
  };

  // Initial burst on promise 1
  useEffect(() => {
    const t = setTimeout(() => spawnHeartBurst(), 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Gentle auto-bloom cadence (never rushes reading)
  useEffect(() => {
    if (isPaused || transitioning) return;
    if (revealedCount < promises.length) {
      const t = setTimeout(() => {
        setRevealedCount((c) => {
          const next = Math.min(promises.length, c + 1);
          spawnHeartBurst();
          audioEngine.playSoftChime(523.25 + next * 38);
          return next;
        });
      }, 6800);
      return () => clearTimeout(t);
    } else {
      onMarkReady?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealedCount, isPaused, transitioning, promises.length, onMarkReady]);

  // Show gentle tap hint after 8s
  useEffect(() => {
    if (revealedCount >= promises.length || isPaused) return;
    const t = setTimeout(() => setShowHint(true), CONTENT.features.hintDelaySeconds * 1000);
    return () => clearTimeout(t);
  }, [revealedCount, isPaused, promises.length]);

  // Ambient petals
  const petals = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${(i * 19 + 6) % 94}%`,
        size: 8 + (i % 3) * 3.5,
        dur: `${9 + (i % 5) * 1.8}s`,
        delay: `${(i % 6) * 1.3}s`,
        dx: `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 3) * 16)}px`,
        rot: `${160 + (i % 4) * 65}deg`,
      })),
    []
  );

  // Canvas 2D: drifting fireflies + heart-shaped particle bursts
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = getCappedDpr(2);
    let fireflies = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = getCappedDpr(2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      fireflies = Array.from({ length: reduced ? 16 : 36 }, () => ({
        x: Math.random() * width,
        y: height * 0.25 + Math.random() * height * 0.72,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.28,
        r: 1.5 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        speed: 1.2 + Math.random() * 2,
      }));
    };

    resize();
    window.addEventListener('resize', resize);

    let last = performance.now();
    let elapsed = 0;

    const render = (now) => {
      rafId = requestAnimationFrame(render);
      if (!tabVisible) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!isPaused) elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      // Fireflies
      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i];
        if (!isPaused && !reduced) {
          f.x += f.vx + Math.sin(elapsed * 0.7 + f.phase) * 0.16;
          f.y += f.vy + Math.cos(elapsed * 0.6 + f.phase) * 0.14;
          if (f.x < -10) f.x = width + 10;
          if (f.x > width + 10) f.x = -10;
          if (f.y < height * 0.15) f.y = height * 0.92;
          if (f.y > height * 0.96) f.y = height * 0.22;
        }
        const glow = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(elapsed * f.speed + f.phase));
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 4.5);
        grad.addColorStop(0, `rgba(255, 232, 156, ${0.82 * glow})`);
        grad.addColorStop(0.45, `rgba(245, 200, 120, ${0.28 * glow})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Heart-shaped particle bursts
      const activeBursts = [];
      for (let i = 0; i < burstsRef.current.length; i++) {
        const b = burstsRef.current[i];
        if (!isPaused) {
          b.x += b.vx;
          b.y += b.vy;
          b.vx *= 0.97;
          b.vy *= 0.97;
          b.life -= b.decay;
        }
        if (b.life > 0) {
          ctx.globalAlpha = b.life;
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.size * b.life + 0.6, 0, Math.PI * 2);
          ctx.fill();
          activeBursts.push(b);
        }
      }
      ctx.globalAlpha = 1;
      burstsRef.current = activeBursts;
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isPaused, tabVisible, reduced]);

  const handleNextPromise = (e) => {
    setShowHint(false);
    if (transitioning) return;
    if (revealedCount < promises.length) {
      const next = revealedCount + 1;
      setRevealedCount(next);
      spawnHeartBurst(e?.clientX, e?.clientY ? e.clientY - 40 : undefined);
      audioEngine.playSoftChime(523.25 + next * 38);
    } else {
      handleFollowLight();
    }
  };

  const handleFollowLight = () => {
    if (transitioning) return;
    audioEngine.playSoftChime(659.25);
    setTransitioning(true);
    setTimeout(() => onComplete?.(), 1200);
  };

  const activePromise = promises[revealedCount - 1];
  const pathProgress = revealedCount / promises.length;

  return (
    <div
      onClick={handleNextPromise}
      className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-5 pt-20 pb-24"
    >
      {/* Ambient floating petals */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {petals.map((p) => (
          <span
            key={p.id}
            style={{
              left: p.left,
              width: p.size,
              height: p.size * 1.2,
              background: 'radial-gradient(circle at 30% 30%, #ffeef3, #f29ab8)',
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

      {/* Layered garden hills + illuminated path that morphs into a river of light */}
      <svg
        viewBox="0 0 400 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] w-full"
      >
        <defs>
          <linearGradient id="hillBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#261844" />
            <stop offset="100%" stopColor="#120b24" />
          </linearGradient>
          <linearGradient id="hillFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1b1236" />
            <stop offset="100%" stopColor="#090517" />
          </linearGradient>
          <linearGradient id="lightPath" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#f5d8a8" stopOpacity="0.9" />
            <stop offset="55%" stopColor="#f7a8c4" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#fff4dc" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        <path d="M0 105 Q95 62 200 92 T400 84 L400 220 L0 220 Z" fill="url(#hillBack)" opacity="0.9" />
        <path d="M0 132 Q115 98 225 128 T400 116 L400 220 L0 220 Z" fill="url(#hillFront)" />

        {/* Glowing river/path winding from bottom center toward horizon */}
        <motion.path
          d="M170 220 Q208 168 188 134 T202 86"
          fill="none"
          stroke="url(#lightPath)"
          strokeLinecap="round"
          initial={{ pathLength: 0.16, strokeWidth: 8, opacity: 0.55 }}
          animate={{
            pathLength: transitioning ? 1 : pathProgress,
            strokeWidth: transitioning ? 42 : 8 + pathProgress * 8,
            opacity: transitioning ? 1 : 0.78,
          }}
          transition={{ duration: transitioning ? 1.1 : 0.9, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: 'drop-shadow(0 0 18px rgba(245, 216, 168, 0.85))' }}
        />
      </svg>

      {/* River-of-light swell transition overlay */}
      <AnimatePresence>
        {transitioning && (
          <motion.div
            initial={{ opacity: 0, scaleY: 0.1 }}
            animate={{ opacity: 1, scaleY: 1.8 }}
            transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed inset-0 z-30 origin-bottom"
            style={{
              background:
                'radial-gradient(circle at 50% 90%, rgba(255, 240, 206, 0.95) 0%, rgba(247, 168, 196, 0.48) 38%, rgba(34, 14, 58, 0.9) 85%)',
            }}
          />
        )}
      </AnimatePresence>

      {/* Canvas fireflies & heart particle bursts */}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-10 h-full w-full" />

      {/* 6 Blooming Flowers */}
      <div className="pointer-events-none absolute inset-0 z-10">
        {FLOWER_SPOTS.map((spot, idx) => (
          <BloomingFlower
            key={idx}
            x={spot.x}
            y={spot.y}
            scale={spot.scale}
            hue={spot.hue}
            bloomed={idx < revealedCount}
          />
        ))}
      </div>

      {/* Hidden golden star #3 nestled gently among the left moonlit garden foliage */}
      <HiddenStar
        starId="star-3"
        collected={collectedStars.includes('star-3')}
        collectedCount={collectedStars.length}
        onCollect={onCollectStar}
        style={{ bottom: '28%', left: '7%' }}
      />

      {/* Chapter heading */}
      <div className="relative z-20 text-center">
        <h2 className="font-handwritten text-gradient-rose text-3xl sm:text-4xl">
          {CONTENT.scene4.heading}
        </h2>
      </div>

      {/* Active Promise floated cleanly in center sky */}
      <div className="relative z-20 my-auto flex w-full max-w-md flex-col items-center text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={`promise-${revealedCount}`}
            initial={{ opacity: 0, y: 20, scale: 0.94, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -18, scale: 1.03, filter: 'blur(6px)' }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="glass-panel flex flex-col items-center rounded-3xl px-6 py-6 sm:px-8 sm:py-7"
          >
            <Heart className="mb-3 h-5 w-5 fill-[#f7a8c4] text-[#f7a8c4] drop-shadow-[0_0_12px_rgba(247,168,196,0.85)]" />
            <p className="text-glow-soft text-[22px] leading-snug font-light text-[#fff6f0] sm:text-[26px]">
              {activePromise}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Promise starlit dots */}
        <div className="mt-5 flex items-center gap-2">
          {promises.map((_, idx) => (
            <span
              key={idx}
              className="rounded-full transition-all duration-500"
              style={{
                width: idx < revealedCount ? 16 : 6,
                height: 6,
                background:
                  idx < revealedCount
                    ? 'linear-gradient(90deg, #f7a8c4, #f5d8a8)'
                    : 'rgba(255, 240, 232, 0.25)',
                boxShadow: idx === revealedCount - 1 ? '0 0 10px #f5d8a8' : 'none',
              }}
            />
          ))}
        </div>
      </div>

      {/* Bottom CTA / hint */}
      <div className="relative z-20 flex h-14 flex-col items-center justify-center">
        {revealedCount >= promises.length ? (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={(e) => {
              e.stopPropagation();
              handleFollowLight();
            }}
            className="glow-btn flex min-h-[48px] items-center gap-2 rounded-full px-6 text-[16px] text-[#fff8f0]"
          >
            <span>{CONTENT.scene4.continueLabel}</span>
            <ArrowRight className="h-4 w-4 text-[#f5d8a8]" />
          </motion.button>
        ) : (
          showHint && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.78 }}
              className="text-xs tracking-[0.14em] text-[#f5d8a8]"
            >
              {CONTENT.scene4.hint}
            </motion.p>
          )
        )}
      </div>
    </div>
  );
}
