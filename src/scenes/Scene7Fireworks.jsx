import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { CONTENT } from '../content.js';
import { getCappedDpr, prefersReducedMotion } from '../engine/devicePerf.js';
import { useTabVisible } from '../engine/useViewport.js';
import { audioEngine } from '../engine/audioEngine.js';

const PALETTES = [
  ['#ffe7b0', '#f5c27b', '#fff5de'],
  ['#ff9ac2', '#f76ca3', '#ffd9e8'],
  ['#f5c9a4', '#e88fb0', '#fff0e6'],
  ['#d9b3ff', '#f7a8c4', '#fff5fa'],
];

export default function Scene7Fireworks({ isPaused, onComplete, onMarkReady }) {
  const [countdown] = useState(0); // Straight into Happy New Year celebration after jar shatters!
  const [showContinue, setShowContinue] = useState(false);

  const canvasRef = useRef(null);
  const rocketsRef = useRef([]);
  const particlesRef = useRef([]);
  const confettiRef = useRef([]);
  const celebratingRef = useRef(true);
  const tabVisible = useTabVisible();
  const reduced = prefersReducedMotion();

  const createBurst = (x, y, forceHeart = false) => {
    const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const isHeart = forceHeart || Math.random() < 0.32;
    const count = reduced ? 28 : isHeart ? 56 : 64;

    audioEngine.playFireworkBurst(isHeart ? 0.85 : 0.65);

    for (let i = 0; i < count; i++) {
      let vx;
      let vy;
      if (isHeart) {
        const t = (i / count) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        );
        const spd = 0.21 + Math.random() * 0.04;
        vx = hx * spd;
        vy = hy * spd;
      } else {
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
        const speed = 1.6 + Math.random() * 3.8;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
      }

      particlesRef.current.push({
        x,
        y,
        vx,
        vy,
        life: 1,
        decay: isHeart ? 0.011 : 0.012 + Math.random() * 0.008,
        size: isHeart ? 2.2 : 1.5 + Math.random() * 2.1,
        color: palette[i % palette.length],
        gravity: isHeart ? 0.032 : 0.055,
        glitter: Math.random() > 0.45,
      });
    }

    // Soft golden core flash
    for (let j = 0; j < (reduced ? 6 : 16); j++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.4 + Math.random() * 1.4;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.9,
        decay: 0.025,
        size: 1.4,
        color: '#fff9ea',
        gravity: 0.02,
        glitter: true,
      });
    }
  };

  const launchRocket = (targetX, targetY, forceHeart = false) => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const sx = targetX ?? w * (0.18 + Math.random() * 0.64);
    const ty = targetY ?? h * (0.16 + Math.random() * 0.34);
    audioEngine.playFireworkLaunch();
    rocketsRef.current.push({
      x: sx,
      y: h + 10,
      tx: sx + (Math.random() - 0.5) * 32,
      ty,
      vy: -(9.5 + Math.random() * 3.5),
      color: '#ffe4b2',
      forceHeart,
      trail: [],
    });
  };

  const spawnConfettiWave = () => {
    const w = window.innerWidth;
    const count = reduced ? 24 : 58;
    const colors = ['#f7a8c4', '#f5d8a8', '#fff4e4', '#e88fb8', '#ffd98a'];
    for (let i = 0; i < count; i++) {
      confettiRef.current.push({
        x: Math.random() * w,
        y: -20 - Math.random() * 180,
        vx: (Math.random() - 0.5) * 1.4,
        vy: 1.3 + Math.random() * 2.1,
        w: 5 + Math.random() * 5,
        h: 3 + Math.random() * 3.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.14,
        color: colors[i % colors.length],
        opacity: 0.85,
      });
    }
  };

  // Launch celebratory opening salvo immediately when the scene appears (no 3-2-1 countdown)
  useEffect(() => {
    celebratingRef.current = true;
    onMarkReady?.();
    audioEngine.playFireworkAmbience();
    spawnConfettiWave();
    createBurst(window.innerWidth * 0.5, window.innerHeight * 0.27, true);
    const t1 = setTimeout(() => launchRocket(window.innerWidth * 0.24, window.innerHeight * 0.25, false), 220);
    const t2 = setTimeout(() => launchRocket(window.innerWidth * 0.76, window.innerHeight * 0.24, true), 480);
    const t3 = setTimeout(() => setShowContinue(true), 4800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      audioEngine.stopFireworkAmbience(550);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Continuous gentle ambient celebration fireworks once countdown ends
  useEffect(() => {
    if (countdown > 0 || isPaused) return;
    const id = setInterval(() => {
      if (!tabVisible) return;
      launchRocket(undefined, undefined, Math.random() < 0.35);
      if (Math.random() < 0.4) {
        setTimeout(() => launchRocket(undefined, undefined, false), 320);
      }
    }, 2200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown, isPaused, tabVisible]);

  // Canvas 2D renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = getCappedDpr(2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = getCappedDpr(2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const render = () => {
      rafId = requestAnimationFrame(render);
      if (!tabVisible) return;

      // Fade previous trails transparently so the subtle background photo shines softly beneath fireworks
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.17)';
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';

      // Rockets ascending
      const nextRockets = [];
      for (let i = 0; i < rocketsRef.current.length; i++) {
        const r = rocketsRef.current[i];
        if (!isPaused) {
          r.trail.push({ x: r.x, y: r.y });
          if (r.trail.length > 7) r.trail.shift();
          r.y += r.vy;
          r.vy *= 0.985;
        }
        for (let k = 0; k < r.trail.length; k++) {
          const pt = r.trail[k];
          ctx.globalAlpha = (k / r.trail.length) * 0.7;
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (r.y <= r.ty || r.vy > -1.2) {
          createBurst(r.x, r.y, r.forceHeart);
        } else {
          nextRockets.push(r);
        }
      }
      rocketsRef.current = nextRockets;

      // Fireworks burst particles (cap to keep low-end phones silky)
      const nextParticles = [];
      const arr = particlesRef.current;
      for (let i = 0; i < arr.length; i++) {
        const p = arr[i];
        if (!isPaused) {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.975;
          p.vy = p.vy * 0.975 + p.gravity;
          p.life -= p.decay;
        }
        if (p.life > 0.02) {
          const flicker = p.glitter ? 0.55 + Math.random() * 0.45 : 1;
          ctx.globalAlpha = Math.max(0, p.life * flicker);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.45 + p.life * 0.65), 0, Math.PI * 2);
          ctx.fill();
          nextParticles.push(p);
        }
      }
      particlesRef.current = nextParticles.slice(-780);
      ctx.globalAlpha = 1;

      // Falling celebratory confetti
      const nextConfetti = [];
      for (let i = 0; i < confettiRef.current.length; i++) {
        const c = confettiRef.current[i];
        if (!isPaused) {
          c.x += c.vx + Math.sin(c.rot) * 0.4;
          c.y += c.vy;
          c.rot += c.vRot;
        }
        if (c.y < height + 30) {
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rot);
          ctx.fillStyle = c.color;
          ctx.globalAlpha = c.opacity;
          ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
          ctx.restore();
          nextConfetti.push(c);
        }
      }
      confettiRef.current = nextConfetti;
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaused, tabVisible]);

  const handleSkyTap = (e) => {
    if (countdown > 0) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    const x = e.clientX - (rect?.left || 0);
    const y = e.clientY - (rect?.top || 0);
    createBurst(x, y, Math.random() < 0.42);
  };

  return (
    <div
      onClick={handleSkyTap}
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-5 text-center"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full cursor-pointer" />

      {/* Countdown Stage (3... 2... 1...) */}
      <AnimatePresence mode="wait">
        {countdown > 0 ? (
          <motion.div
            key={`cd-${countdown}`}
            initial={{ opacity: 0, scale: 0.45, filter: 'blur(8px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 1.55, filter: 'blur(10px)' }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none relative z-20 flex flex-col items-center"
          >
            <span className="text-xs tracking-[0.28em] text-[#f5d8a8]/80 uppercase">
              Counting down to {CONTENT.targetYear}
            </span>
            <span className="text-gradient-rose text-glow-gold mt-2 text-[128px] leading-none font-light tabular-nums sm:text-[168px]">
              {countdown}
            </span>
          </motion.div>
        ) : (
          <motion.div
            key="celebrate"
            initial={{ opacity: 0, y: 24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none relative z-20 flex w-full max-w-lg flex-col items-center"
          >
            <div className="glass-pill mb-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs tracking-[0.24em] text-[#ffe8b3] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Welcome {CONTENT.scene7.yearLabel}</span>
            </div>

            <h1 className="text-gradient-rose text-glow-gold text-[32px] leading-[1.18] font-semibold tracking-[0.06em] sm:text-[44px]">
              {CONTENT.scene7.heading}
            </h1>

            <p className="font-handwritten mt-4 max-w-sm text-[26px] leading-snug text-[#fff3ea] sm:text-[32px]">
              {CONTENT.scene7.subheading}
            </p>

            <p className="mt-6 text-xs tracking-[0.14em] text-[#f5d8a8]/80">
              {CONTENT.scene7.hint}
            </p>

            {showContinue && (
              <motion.button
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={(e) => {
                  e.stopPropagation();
                  onComplete?.();
                }}
                className="glow-btn pointer-events-auto mt-7 flex min-h-[50px] items-center gap-2 rounded-full px-7 text-[16px] text-[#fff8f0]"
              >
                <span>{CONTENT.scene7.continueLabel}</span>
                <ArrowRight className="h-4 w-4 text-[#f5d8a8]" />
              </motion.button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
