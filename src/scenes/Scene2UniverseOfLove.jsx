import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CONTENT } from '../content.js';
import { getCappedDpr, getParticleBudget, prefersReducedMotion } from '../engine/devicePerf.js';
import { useTabVisible } from '../engine/useViewport.js';
import { audioEngine } from '../engine/audioEngine.js';
import HiddenStar from '../components/HiddenStar.jsx';

/**
 * Parametric heart equation normalized to unit radius.
 */
function heartPoint(t) {
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = -(
    13 * Math.cos(t) -
    5 * Math.cos(2 * t) -
    2 * Math.cos(3 * t) -
    Math.cos(4 * t)
  );
  return { x: x / 17, y: y / 17 };
}

/**
 * Rectangular envelope silhouette for the end morphing transition.
 */
function envelopePoint(u) {
  // u in [0, 1) -> trace outer rectangle + diagonal V flap
  if (u < 0.72) {
    const p = u / 0.72;
    const per = p * 4;
    if (per < 1) return { x: -1 + per * 2, y: -0.62 };
    if (per < 2) return { x: 1, y: -0.62 + (per - 1) * 1.24 };
    if (per < 3) return { x: 1 - (per - 2) * 2, y: 0.62 };
    return { x: -1, y: 0.62 - (per - 3) * 1.24 };
  }
  const fp = (u - 0.72) / 0.28;
  if (fp < 0.5) {
    const k = fp * 2;
    return { x: -1 + k * 1, y: -0.62 + k * 0.78 };
  }
  const k = (fp - 0.5) * 2;
  return { x: k * 1, y: 0.16 - k * 0.78 };
}

function drawFallingHeart(ctx, x, y, size, color, alpha, rot) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  const s = size / 10;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 3 * s);
  ctx.bezierCurveTo(-5 * s, -2 * s, -9.5 * s, 2 * s, 0, 9.5 * s);
  ctx.bezierCurveTo(9.5 * s, 2 * s, 5 * s, -2 * s, 0, 3 * s);
  ctx.fill();
  ctx.restore();
}

export default function Scene2UniverseOfLove({
  isPaused,
  onComplete,
  onMarkReady,
  collectedStars,
  onCollectStar,
}) {
  const canvasRef = useRef(null);
  const pointerRef = useRef({ x: -9999, y: -9999, active: false });
  const foldingRef = useRef(false);
  const foldTimerRef = useRef(null);
  const tabVisible = useTabVisible();
  const reduced = prefersReducedMotion();

  const [msgIndex, setMsgIndex] = useState(0); // 0, 1, 2
  const [folding, setFolding] = useState(false);

  const messages = CONTENT.scene2.messages;
  const onCompleteRef = useRef(onComplete);
  const onMarkReadyRef = useRef(onMarkReady);
  onCompleteRef.current = onComplete;
  onMarkReadyRef.current = onMarkReady;

  // Clean up any pending fold handoff timer on unmount
  useEffect(() => {
    return () => {
      if (foldTimerRef.current) clearTimeout(foldTimerRef.current);
    };
  }, []);

  // Fully automatic message cadence -> auto-fold into envelope -> auto-advance to Scene 3 (no taps needed!)
  useEffect(() => {
    if (isPaused || folding) return;
    if (msgIndex < messages.length - 1) {
      const t = setTimeout(() => {
        setMsgIndex((i) => i + 1);
      }, 4500);
      return () => clearTimeout(t);
    } else {
      onMarkReadyRef.current?.();
      const t = setTimeout(() => {
        foldingRef.current = true;
        setFolding(true);
        audioEngine.playSoftChime(523.25);
        foldTimerRef.current = setTimeout(() => {
          onCompleteRef.current?.();
        }, 1900);
      }, 5200);
      return () => clearTimeout(t);
    }
  }, [msgIndex, isPaused, folding, messages.length]);

  // Interactive Canvas 2D galaxy zoom -> spiraling pulsing heart -> envelope fold
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = getCappedDpr(2);

    const heartCount = Math.floor(getParticleBudget(720, 520, 290));
    const warpCount = Math.floor(getParticleBudget(140, 88, 52));
    const rainHeartCount = reduced ? 10 : Math.floor(getParticleBudget(38, 28, 18));

    let particles = [];
    let warpStars = [];
    let fallingHearts = [];

    const setup = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = getCappedDpr(2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Position heart cleanly in upper-middle so messages below never overlap it!
      const cx = width / 2;
      const cy = height * 0.36;
      const scale = Math.min(width * 0.32, height * 0.2, 168);

      particles = Array.from({ length: heartCount }, (_, i) => {
        const u = i / heartCount;
        const t = u * Math.PI * 2;
        const hp = heartPoint(t);
        const ep = envelopePoint(u);
        // Layer inner volume + crisp luminous rim
        const isOutline = i % 3 !== 0;
        const spread = isOutline ? 0.94 + Math.random() * 0.14 : 0.2 + Math.random() * 0.78;
        const angle = Math.random() * Math.PI * 2;
        const startDist = Math.max(width, height) * (0.45 + Math.random() * 0.6);

        return {
          x: cx + Math.cos(angle) * startDist,
          y: cy + Math.sin(angle) * startDist,
          vx: 0,
          vy: 0,
          hx: hp.x * scale * spread,
          hy: hp.y * scale * spread,
          ex: ep.x * Math.min(130, scale * 0.88),
          ey: ep.y * Math.min(130, scale * 0.88),
          size: isOutline ? 1.5 + Math.random() * 1.9 : 1.0 + Math.random() * 1.5,
          color:
            i % 5 === 0
              ? '#ffe3a8'
              : i % 3 === 0
                ? '#f79fc4'
                : i % 2 === 0
                  ? '#f074a8'
                  : '#f5c79e',
          orbitPhase: Math.random() * Math.PI * 2,
          orbitSpeed: 0.7 + Math.random() * 1.2,
          spiralDelay: Math.random() * 1.6,
        };
      });

      warpStars = Array.from({ length: warpCount }, () => ({
        angle: Math.random() * Math.PI * 2,
        dist: 10 + Math.random() * Math.max(width, height) * 0.65,
        speed: 1.5 + Math.random() * 4.5,
        size: 0.8 + Math.random() * 1.6,
        tint: Math.random() > 0.6 ? '#f7b7d0' : '#fff2dc',
      }));

      // Dreamy falling glowing mini hearts raining across the cosmos
      const heartColors = ['#f7a8c4', '#ff8fb8', '#f5d8a8', '#ffd2e4', '#e888b0'];
      fallingHearts = Array.from({ length: rainHeartCount }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height - height * 0.2,
        speedY: 0.65 + Math.random() * 1.15,
        swayAmp: 12 + Math.random() * 20,
        swaySpeed: 0.8 + Math.random() * 1.1,
        swayPhase: Math.random() * Math.PI * 2,
        size: 5 + Math.random() * 7.5,
        rot: (Math.random() - 0.5) * 0.5,
        rotSpeed: (Math.random() - 0.5) * 0.015,
        alpha: 0.26 + Math.random() * 0.5,
        color: heartColors[i % heartColors.length],
      }));
    };

    setup();
    window.addEventListener('resize', setup);

    let last = performance.now();
    let elapsed = 0;

    const render = (now) => {
      rafId = requestAnimationFrame(render);
      if (!tabVisible) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!isPaused) elapsed += dt;

      // Soft motion trail fade for lush glowing flow
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height * 0.36;

      // Soft dreamy rain of glowing hearts drifting down behind & around the particle heart
      for (let i = 0; i < fallingHearts.length; i++) {
        const fh = fallingHearts[i];
        if (!isPaused && !reduced) {
          fh.y += fh.speedY;
          fh.rot += fh.rotSpeed;
          if (fh.y > height + 24) {
            fh.y = -24;
            fh.x = Math.random() * width;
          }
        }
        const hx = fh.x + (reduced ? 0 : Math.sin(elapsed * fh.swaySpeed + fh.swayPhase) * fh.swayAmp);
        const fade = fh.y < 30 ? Math.max(0, (fh.y + 24) / 54) : fh.y > height - 60 ? Math.max(0, (height + 24 - fh.y) / 84) : 1;
        drawFallingHeart(ctx, hx, fh.y, fh.size, fh.color, fh.alpha * fade, fh.rot);
      }

      // Flying-into-galaxy background starfield
      const warpPhase = Math.max(0.28, 1 - elapsed * 0.14);
      for (let i = 0; i < warpStars.length; i++) {
        const ws = warpStars[i];
        if (!isPaused && !reduced) {
          ws.dist += ws.speed * (0.45 + warpPhase * 1.9);
          if (ws.dist > Math.max(width, height) * 0.75) {
            ws.dist = 8 + Math.random() * 35;
            ws.angle = Math.random() * Math.PI * 2;
          }
        }
        const x = cx + Math.cos(ws.angle) * ws.dist;
        const y = cy + Math.sin(ws.angle) * ws.dist;
        const len = reduced ? 0 : ws.speed * warpPhase * 3.8;
        const px = cx + Math.cos(ws.angle) * Math.max(0, ws.dist - len);
        const py = cy + Math.sin(ws.angle) * Math.max(0, ws.dist - len);

        ctx.strokeStyle = ws.tint;
        ctx.globalAlpha = Math.min(0.8, ws.dist / 220) * 0.55;
        ctx.lineWidth = ws.size;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Natural double-beat heartbeat rhythm ("lub-dub")
      const beatCycle = elapsed % 1.38;
      const lub = Math.exp(-Math.pow((beatCycle - 0.18) / 0.08, 2)) * 0.075;
      const dub = Math.exp(-Math.pow((beatCycle - 0.42) / 0.07, 2)) * 0.048;
      const beat = reduced ? 1 : 1 + lub + dub;

      // Soft pulsing ambient heart glow behind particles
      const auraR = Math.min(width, height) * 0.34 * beat;
      const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, auraR);
      aura.addColorStop(0, foldingRef.current ? 'rgba(245, 216, 168, 0.28)' : 'rgba(235, 112, 162, 0.24)');
      aura.addColorStop(0.55, 'rgba(130, 52, 146, 0.12)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
      ctx.fill();

      const pointer = pointerRef.current;

      // Update and render heart / folded-envelope particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        let tx;
        let ty;

        if (foldingRef.current) {
          tx = cx + p.ex;
          ty = cy + p.ey;
        } else {
          // Spiral inward during first ~3 seconds
          const spiralT = Math.max(0, 1 - Math.max(0, elapsed - p.spiralDelay * 0.4) / 2.6);
          const swirlAngle = spiralT * 2.2;
          const bx = p.hx * beat;
          const by = p.hy * beat;
          const rx = bx * Math.cos(swirlAngle) - by * Math.sin(swirlAngle);
          const ry = bx * Math.sin(swirlAngle) + by * Math.cos(swirlAngle);
          const drift = reduced ? 0 : Math.sin(elapsed * p.orbitSpeed + p.orbitPhase) * 2.2;
          tx = cx + rx + drift;
          ty = cy + ry + drift;
        }

        if (!isPaused) {
          // Gentle spring return toward target shape
          const pull = foldingRef.current ? 0.095 : 0.058;
          p.vx += (tx - p.x) * pull;
          p.vy += (ty - p.y) * pull;

          // Interactive touch repulsion
          if (pointer.active && !foldingRef.current) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            const radius = 98;
            if (distSq < radius * radius && distSq > 0.1) {
              const dist = Math.sqrt(distSq);
              const force = ((radius - dist) / radius) * 4.4;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }

          p.vx *= 0.82;
          p.vy *= 0.82;
          p.x += p.vx;
          p.y += p.vy;
        }

        const glow = 0.65 + 0.35 * Math.sin(elapsed * 2.4 + p.orbitPhase);
        ctx.globalAlpha = glow;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', setup);
    };
  }, [isPaused, tabVisible, reduced]);

  // Pointer interaction handlers for pushing particles
  const updatePointer = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    };
  };

  const clearPointer = () => {
    pointerRef.current.active = false;
  };

  // Distinct entrance/exit motion variants for each of the 3 messages
  const messageVariants = [
    // Message 1: soft upward blur-to-clarity drift
    {
      initial: { opacity: 0, y: 24, filter: 'blur(8px)' },
      animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
      exit: { opacity: 0, y: -18, filter: 'blur(6px)' },
      transition: { duration: 1.0, ease: [0.22, 1, 0.36, 1] },
    },
    // Message 2: cinematic wide-to-tight letter-spacing glide
    {
      initial: { opacity: 0, letterSpacing: '0.16em', scale: 0.96 },
      animate: { opacity: 1, letterSpacing: '0.01em', scale: 1 },
      exit: { opacity: 0, x: -30, filter: 'blur(4px)' },
      transition: { duration: 1.05, ease: [0.22, 1, 0.36, 1] },
    },
    // Message 3: warm luminous bloom in center
    {
      initial: { opacity: 0, scale: 0.86, y: 12 },
      animate: { opacity: 1, scale: 1, y: 0 },
      exit: { opacity: 0, scale: 1.08, filter: 'blur(6px)' },
      transition: { duration: 1.15, ease: [0.22, 1, 0.36, 1] },
    },
  ];

  const activeVariant = messageVariants[msgIndex % messageVariants.length];

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-end overflow-hidden px-6 pb-28 sm:pb-32"
      onPointerDown={updatePointer}
      onPointerMove={updatePointer}
      onPointerUp={clearPointer}
      onPointerCancel={clearPointer}
      onPointerLeave={clearPointer}
    >
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

      {/* Hidden golden star #2 tucked softly in the upper-left galaxy */}
      <HiddenStar
        starId="star-2"
        collected={collectedStars.includes('star-2')}
        collectedCount={collectedStars.length}
        onCollect={onCollectStar}
        style={{ top: '20%', left: '10%' }}
      />

      {/* Luminous envelope hint silhouette fading in during the fold transition */}
      <AnimatePresence>
        {folding && (
          <motion.div
            initial={{ opacity: 0, scale: 0.72 }}
            animate={{ opacity: 0.88, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, delay: 0.5 }}
            className="pointer-events-none absolute top-[36%] left-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            <div className="h-24 w-36 rounded-xl border border-[#f5d8a8]/65 bg-gradient-to-br from-[#f7d8df]/20 to-[#d96b98]/15 shadow-[0_0_50px_rgba(245,216,168,0.45)] backdrop-blur-sm" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message stage cleanly positioned below the heart (auto-advances 1 by 1!) */}
      <div className="pointer-events-none relative z-20 flex w-full max-w-md flex-col items-center text-center">
        <div className="flex min-h-[96px] items-center justify-center">
          <AnimatePresence mode="wait">
            {!folding && (
              <motion.p
                key={`msg-${msgIndex}`}
                initial={activeVariant.initial}
                animate={activeVariant.animate}
                exit={activeVariant.exit}
                transition={activeVariant.transition}
                className={`select-none ${
                  msgIndex === 2
                    ? 'font-handwritten text-gradient-rose text-glow-gold text-[32px] leading-snug sm:text-[40px]'
                    : 'text-glow-soft text-[22px] leading-relaxed font-light text-[#fff2ec] sm:text-[26px]'
                }`}
              >
                {messages[msgIndex]}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Subtle 3-dot chapter progress indicator */}
        {!folding && (
          <div className="mt-4 flex items-center gap-2.5">
            {messages.map((_, idx) => (
              <span
                key={idx}
                className="block rounded-full transition-all duration-500"
                style={{
                  width: idx === msgIndex ? 18 : 6,
                  height: 6,
                  background:
                    idx === msgIndex
                      ? 'linear-gradient(90deg, #f7a8c4, #f5d8a8)'
                      : idx < msgIndex
                        ? 'rgba(245, 216, 168, 0.55)'
                        : 'rgba(255, 240, 232, 0.25)',
                  boxShadow: idx === msgIndex ? '0 0 12px rgba(245, 216, 168, 0.75)' : 'none',
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
