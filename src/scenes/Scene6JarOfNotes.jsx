import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, Heart } from 'lucide-react';
import { CONTENT, TOTAL_HIDDEN_STARS } from '../content.js';
import { audioEngine } from '../engine/audioEngine.js';
import { getCappedDpr, prefersReducedMotion } from '../engine/devicePerf.js';
import { useTabVisible } from '../engine/useViewport.js';

const DURATIONS = {
  lift: 900,
  inflate: 3650, // exact sync to /music/star_blast_sound.mp3 rise slice (0.65s -> 4.30s)
  pop: 460, // ~83ms hush (p=0.18), then THA! blast slice (5.05s -> 7.00s)
  note: 950,
  goodbye: 1200,
  ending: 1600,
  crack: 4300, // synced directly to /music/jar_breaks.wav (4.719s total with shatter!)
  shatter: 420, // snap straight out of the burst flash directly into Happy New Year!
};

const STAR_COLORS = ['#f7a8c4', '#f5d8a8', '#ffd9e8', '#f3b7d0', '#ffe5b0', '#f8b9d2', '#ffd9a8'];
const GOODBYE_MODES = ['butterflies', 'petals', 'stardust', 'heart'];

function shuffleIndices(length) {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getReadDuration(text) {
  return Math.max(3500, 2600 + (text?.length || 0) * 52);
}

function qBezier(p0, p1, p2, t) {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

/**
 * Computes balloon-like inflation inside the jar:
 * - Breath 1 (0..0.28): gentle puff
 * - Breath 2 (0.28..0.58): rounder & brighter
 * - Breath 3 (0.58..0.78): full taut balloon pressing with warm light
 * - Pre-pop tension (0.78..1.0): rapid vibration, squash-stretch, radiant peak!
 */
function getBalloonMetrics(p) {
  let scale = 1;
  let stretchX = 1;
  let stretchY = 1;
  let vibX = 0;
  let vibY = 0;
  let puff = 0; // 0 = crisp star, 1 = full glowing round balloon
  let tension = 0; // 0..1 intensity of pre-pop tremor
  let jarScale = 1;
  let jarShakeX = 0;

  if (p < 0.28) {
    const k = p / 0.28;
    const swell = Math.sin(k * Math.PI * 0.85);
    scale = 1 + swell * 0.42;
    stretchX = 1 + Math.sin(k * Math.PI) * 0.08;
    stretchY = 1 - Math.sin(k * Math.PI) * 0.05;
    puff = k * 0.3;
    jarScale = 1 + swell * 0.014;
  } else if (p < 0.58) {
    const k = (p - 0.28) / 0.3;
    const swell = Math.sin(k * Math.PI * 0.85);
    scale = 1.24 + swell * 0.66;
    stretchX = 1 - Math.sin(k * Math.PI) * 0.07;
    stretchY = 1 + Math.sin(k * Math.PI) * 0.1;
    puff = 0.3 + k * 0.34;
    vibX = Math.sin(p * 62) * (0.9 * k);
    vibY = Math.cos(p * 54) * (0.7 * k);
    jarScale = 1 + swell * 0.022;
  } else if (p < 0.78) {
    const k = (p - 0.58) / 0.2;
    const swell = Math.sin(k * Math.PI * 0.55);
    scale = 1.72 + swell * 0.66;
    stretchX = 1 + Math.sin(k * Math.PI) * 0.1;
    stretchY = 1 - Math.sin(k * Math.PI) * 0.07;
    puff = 0.64 + k * 0.3;
    tension = k * 0.45;
    vibX = Math.sin(p * 95) * (1.8 + k * 1.4);
    vibY = Math.cos(p * 88) * (1.4 + k * 1.1);
    jarScale = 1 + swell * 0.032;
    jarShakeX = Math.sin(p * 72) * (0.8 * k);
  } else {
    // High-tension pre-pop vibrate — looks genuinely about to burst!
    const k = (p - 0.78) / 0.22;
    tension = 0.45 + k * 0.55;
    puff = 0.94 + k * 0.06;
    scale = 2.34 + Math.sin(k * Math.PI * 3) * 0.09 + k * 0.18;
    const pulse = Math.sin(k * Math.PI * 9);
    stretchX = 1 + pulse * (0.09 + k * 0.05);
    stretchY = 1 - pulse * (0.08 + k * 0.04);
    const amp = 3.0 + k * 3.8;
    vibX = Math.sin(p * 165) * amp;
    vibY = Math.cos(p * 148) * (amp * 0.88);
    jarScale = 1.032 + k * 0.018;
    jarShakeX = Math.sin(p * 140) * (1.4 + k * 1.6);
  }

  return { scale, stretchX, stretchY, vibX, vibY, puff, tension, jarScale, jarShakeX };
}

function drawMiniHeart(ctx, x, y, size, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.translate(x, y);
  const s = size / 10;
  ctx.beginPath();
  ctx.moveTo(0, 3 * s);
  ctx.bezierCurveTo(-5 * s, -2 * s, -9 * s, 2 * s, 0, 9 * s);
  ctx.bezierCurveTo(9 * s, 2 * s, 5 * s, -2 * s, 0, 3 * s);
  ctx.fill();
  ctx.restore();
}

export default function Scene6JarOfNotes({
  isPaused,
  openedNotes,
  onOpenNote,
  collectedStars,
  onComplete,
}) {
  const notes = CONTENT.scene6.notes;
  const reduced = prefersReducedMotion();
  const tabVisible = useTabVisible();

  const secretUnlocked =
    CONTENT.features.enableHiddenStars && collectedStars.length >= TOTAL_HIDDEN_STARS;

  // Non-repeating shuffled order per scene visit
  const orderRef = useRef(null);
  if (!orderRef.current) {
    orderRef.current = shuffleIndices(notes.length);
  }

  const [phase, setPhase] = useState('lift'); // lift | inflate | pop | note | read | goodbye | ending | crack | shatter
  const [crackStage, setCrackStage] = useState(0); // 0 -> 1 -> 2 -> 3
  const [seqPos, setSeqPos] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [secretOpen, setSecretOpen] = useState(false);
  const [jarReturnGlow, setJarReturnGlow] = useState(false);

  // Refs for ultra-smooth 60fps transforms inside the jar (zero React thrash)
  const containerRef = useRef(null);
  const jarWrapRef = useRef(null);
  const jarBodyRef = useRef(null);
  const jarInnerGlowRef = useRef(null);
  const corkRef = useRef(null);
  const activeStarRef = useRef(null);
  const balloonOrbRef = useRef(null);
  const stressRingsRef = useRef(null);
  const burstFlashRef = useRef(null);
  const burstRingRef = useRef(null);
  const shatterFlashRef = useRef(null);
  const jarCanvasRef = useRef(null); // snowglobe particles clipped INSIDE glass jar!
  const skyCanvasRef = useRef(null); // return stardust & full-screen shattered glass shards

  const jarParticlesRef = useRef([]); // shards, hearts, glitter bouncing inside glass!
  const skyParticlesRef = useRef([]); // stardust returning back into the jar + shattering glass shards

  const stateRef = useRef({
    phase: 'lift',
    seqPos: 0,
    elapsed: 0,
    duration: DURATIONS.lift,
    popTriggered: false,
    noteRecorded: false,
    crackStage: 0,
    shatterTriggered: false,
    usingJarWav: false,
    trailTick: 0,
    // Relative coords inside the 204x244 glass body
    starStart: { x: 102, y: 175 },
    starCenter: { x: 102, y: 92 },
    burstViewport: { x: window.innerWidth / 2, y: window.innerHeight * 0.44 },
  });

  const activePauseRef = useRef(false);
  activePauseRef.current = isPaused || isHolding || secretOpen || !tabVisible;

  const onOpenNoteRef = useRef(onOpenNote);
  onOpenNoteRef.current = onOpenNote;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Resting star positions in the lower chamber of the jar (percent inside body)
  const restingStars = useMemo(
    () => [
      { left: 24, top: 76, color: '#f7a8c4', rot: -14 },
      { left: 53, top: 79, color: '#f5d8a8', rot: 18 },
      { left: 38, top: 65, color: '#ffd9e8', rot: 8 },
      { left: 69, top: 67, color: '#f3b7d0', rot: -22 },
      { left: 26, top: 55, color: '#ffe5b0', rot: 26 },
      { left: 51, top: 54, color: '#f8b9d2', rot: -8 },
      { left: 71, top: 52, color: '#f5d8a8', rot: 12 },
    ],
    []
  );

  const butterflies = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        id: i,
        tx: (i % 2 === 0 ? -1 : 1) * (58 + (i % 3) * 44),
        ty: -120 - (i % 4) * 38,
        rot: (i % 2 === 0 ? -1 : 1) * (12 + (i % 3) * 14),
        scale: 0.72 + (i % 3) * 0.24,
        color: i % 2 === 0 ? '#f7b2cd' : '#ffe3a8',
        delay: i * 0.045,
      })),
    []
  );

  const petals = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        sx: (i % 5 - 2) * 36,
        sy: (Math.floor(i / 5) - 1) * 28,
        tx: (i % 2 === 0 ? -1 : 1) * (90 + (i % 4) * 42),
        ty: 45 + (i % 5) * 34,
        rot: 180 + i * 42,
        scale: 0.75 + (i % 3) * 0.28,
        color: i % 3 === 0 ? '#ffe0eb' : i % 2 === 0 ? '#f598ba' : '#f5d8a8',
        delay: i * 0.025,
      })),
    []
  );

  const currentNoteIndex = orderRef.current[Math.min(seqPos, notes.length - 1)];
  const currentNoteText = notes[currentNoteIndex] || '';
  const currentStarColor = STAR_COLORS[currentNoteIndex % STAR_COLORS.length];
  const currentGoodbyeMode = GOODBYE_MODES[seqPos % GOODBYE_MODES.length];

  // Get exact pixel geometry inside the glass jar body
  const getJarMetrics = () => {
    const rect = jarBodyRef.current?.getBoundingClientRect();
    const w = rect?.width || 196;
    const h = rect?.height || 240;
    return { w, h, left: rect?.left || window.innerWidth / 2 - w / 2, top: rect?.top || window.innerHeight * 0.3 };
  };

  // Spawn snowglobe-like pop burst contained INSIDE the glass walls!
  const spawnInsidePopBurst = (x, y, starColor) => {
    if (reduced) return;
    const count = 48;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const spd = 1.6 + Math.random() * 3.8;
      const kind = i % 5 === 0 ? 'heart' : i % 3 === 0 ? 'shard' : 'glitter';
      jarParticlesRef.current.push({
        type: kind,
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 0.65,
        life: 1,
        decay: kind === 'glitter' ? 0.011 + Math.random() * 0.008 : 0.013 + Math.random() * 0.008,
        size: kind === 'shard' ? 4.2 + Math.random() * 3.6 : kind === 'heart' ? 6.5 + Math.random() * 3.5 : 1.7 + Math.random() * 2.1,
        color:
          kind === 'heart'
            ? i % 2 === 0
              ? '#ff9ec2'
              : '#ffd6e6'
            : kind === 'shard'
              ? starColor
              : '#fff0be',
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.24,
        gravity: 0.08,
      });
    }
  };

  // Spawn stardust curving back into the jar neck
  const spawnStardustToJar = () => {
    if (reduced) return;
    const jm = getJarMetrics();
    const tx = jm.left + jm.w / 2;
    const ty = jm.top + 14;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.46;
    const count = window.innerWidth < 460 ? 40 : 54;
    for (let i = 0; i < count; i++) {
      const sx = cx + (Math.random() - 0.5) * Math.min(260, window.innerWidth * 0.7);
      const sy = cy + (Math.random() - 0.5) * 140;
      const side = (Math.random() - 0.5) * 130;
      skyParticlesRef.current.push({
        sx,
        sy,
        cx: (sx + tx) / 2 + side,
        cy: Math.min(sy, ty) - 42 + Math.random() * 30,
        tx: tx + (Math.random() - 0.5) * 28,
        ty: ty + (Math.random() - 0.5) * 10,
        t: -Math.random() * 0.22,
        speed: 0.92 + Math.random() * 0.3,
        size: 1.8 + Math.random() * 2.6,
        color: i % 2 === 0 ? '#ffe6ad' : '#f9b2cd',
      });
    }
  };

  // Spawn dramatic shattering glass polygon shards exploding outward across the whole screen
  const spawnGlassShatter = () => {
    const jm = getJarMetrics();
    const cx = jm.left + jm.w / 2;
    const cy = jm.top + jm.h / 2;

    if (!reduced) {
      const shardCount = window.innerWidth < 460 ? 38 : 54;
      for (let i = 0; i < shardCount; i++) {
        // Seed origin distributed across the jar silhouette so it genuinely explodes apart
        const ox = cx + (Math.random() - 0.5) * jm.w * 0.85;
        const oy = cy + (Math.random() - 0.5) * jm.h * 0.88;
        const dx = ox - cx;
        const dy = oy - cy;
        const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.45;
        const speed = 3.2 + Math.random() * 8.2;

        // Irregular glossy glass shard triangle/quad vertices
        const r = 10 + Math.random() * 20;
        const pts = [
          { x: (Math.random() * 0.5 - 0.25) * r, y: -r * (0.7 + Math.random() * 0.5) },
          { x: r * (0.55 + Math.random() * 0.55), y: (Math.random() * 0.6 - 0.2) * r },
          { x: (Math.random() * 0.5 - 0.25) * r, y: r * (0.55 + Math.random() * 0.5) },
        ];
        if (Math.random() > 0.42) {
          pts.push({ x: -r * (0.5 + Math.random() * 0.5), y: (Math.random() * 0.5 - 0.25) * r });
        }

        skyParticlesRef.current.push({
          type: 'glassShard',
          x: ox,
          y: oy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (1.2 + Math.random() * 2.2),
          gravity: 0.19,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.28,
          pts,
          tint: i % 3 === 0 ? 'rgba(255, 240, 224, 0.58)' : i % 2 === 0 ? 'rgba(247, 198, 220, 0.5)' : 'rgba(245, 222, 178, 0.48)',
          edge: i % 2 === 0 ? 'rgba(255, 255, 255, 0.92)' : 'rgba(255, 234, 190, 0.85)',
          life: 1,
          decay: 0.009 + Math.random() * 0.007,
        });
      }

      // Luminous golden-pink sparkle burst riding the glass explosion
      const dustCount = window.innerWidth < 460 ? 34 : 48;
      for (let k = 0; k < dustCount; k++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 2.0 + Math.random() * 7.0;
        skyParticlesRef.current.push({
          type: 'burstSpark',
          x: cx + (Math.random() - 0.5) * 40,
          y: cy + (Math.random() - 0.5) * 40,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 0.8,
          gravity: 0.06,
          size: 1.8 + Math.random() * 2.8,
          color: k % 3 === 0 ? '#fff6e0' : k % 2 === 0 ? '#f7a8c4' : '#f5d8a8',
          life: 1,
          decay: 0.012 + Math.random() * 0.009,
        });
      }
    }
  };

  // Prepare star start & center coordinates inside the glass jar
  const setupStarFlight = (seqIdx) => {
    const noteIdx = orderRef.current[Math.min(seqIdx, notes.length - 1)];
    const rs = restingStars[noteIdx % restingStars.length];
    const jm = getJarMetrics();
    const startX = (rs.left / 100) * jm.w;
    const startY = (rs.top / 100) * jm.h;
    // Always float to spacious upper-middle center INSIDE the jar
    const centerX = jm.w * (0.47 + (seqIdx % 3 - 1) * 0.045);
    const centerY = jm.h * 0.36;

    stateRef.current.starStart = { x: startX, y: startY };
    stateRef.current.starCenter = { x: centerX, y: centerY };
    stateRef.current.burstViewport = {
      x: jm.left + centerX,
      y: jm.top + centerY,
    };
  };

  // Single master animation & sequence loop
  useEffect(() => {
    const jarCanvas = jarCanvasRef.current;
    const skyCanvas = skyCanvasRef.current;
    if (!jarCanvas || !skyCanvas) return;
    const jCtx = jarCanvas.getContext('2d');
    const sCtx = skyCanvas.getContext('2d');
    if (!jCtx || !sCtx) return;

    let rafId = null;
    let dpr = getCappedDpr(2);
    let sw = window.innerWidth;
    let sh = window.innerHeight;
    let jw = 196;
    let jh = 240;

    const resize = () => {
      dpr = getCappedDpr(2);
      sw = window.innerWidth;
      sh = window.innerHeight;
      skyCanvas.width = Math.floor(sw * dpr);
      skyCanvas.height = Math.floor(sh * dpr);
      skyCanvas.style.width = `${sw}px`;
      skyCanvas.style.height = `${sh}px`;
      sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const jm = getJarMetrics();
      jw = jm.w;
      jh = jm.h;
      jarCanvas.width = Math.floor(jw * dpr);
      jarCanvas.height = Math.floor(jh * dpr);
      jarCanvas.style.width = `${jw}px`;
      jarCanvas.style.height = `${jh}px`;
      jCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      setupStarFlight(stateRef.current.seqPos);
    };

    resize();
    window.addEventListener('resize', resize);

    let last = performance.now();

    const enterPhase = (nextPhase, nextSeqPos = stateRef.current.seqPos) => {
      const st = stateRef.current;
      st.phase = nextPhase;
      st.seqPos = nextSeqPos;
      st.elapsed = 0;
      st.popTriggered = false;

      if (nextPhase === 'lift') {
        st.noteRecorded = false;
        setupStarFlight(nextSeqPos);
        st.duration = reduced ? 320 : DURATIONS.lift;
        setSeqPos(nextSeqPos);
      } else if (nextPhase === 'inflate') {
        setupStarFlight(nextSeqPos);
        st.duration = reduced ? 320 : DURATIONS.inflate;
        audioEngine.playStarBlastRise(st.duration / 1000);
      } else if (nextPhase === 'pop') {
        st.duration = reduced ? 180 : DURATIONS.pop;
      } else if (nextPhase === 'note') {
        st.duration = reduced ? 450 : DURATIONS.note;
        if (!st.noteRecorded) {
          st.noteRecorded = true;
          const idx = orderRef.current[Math.min(nextSeqPos, notes.length - 1)];
          onOpenNoteRef.current?.(idx);
        }
      } else if (nextPhase === 'read') {
        const idx = orderRef.current[Math.min(nextSeqPos, notes.length - 1)];
        st.duration = getReadDuration(notes[idx]);
      } else if (nextPhase === 'goodbye') {
        st.duration = reduced ? 550 : DURATIONS.goodbye;
        const mode = GOODBYE_MODES[nextSeqPos % GOODBYE_MODES.length];
        if (mode === 'stardust') {
          spawnStardustToJar();
          setJarReturnGlow(true);
          setTimeout(() => setJarReturnGlow(false), 1400);
        }
      } else if (nextPhase === 'ending') {
        st.duration = DURATIONS.ending;
        setCrackStage(0);
      } else if (nextPhase === 'crack') {
        st.duration = reduced ? 900 : DURATIONS.crack;
        st.crackStage = 1;
        setCrackStage(1);
        audioEngine.setDucked(true); // gently lower theme.mp3 so jar_breaks.wav shines clearly!
        st.usingJarWav = audioEngine.playJarBreakSound(1.0);
        if (!st.usingJarWav) audioEngine.playGlassCrack();
      } else if (nextPhase === 'shatter') {
        st.duration = reduced ? 650 : DURATIONS.shatter;
        st.shatterTriggered = true;
        audioEngine.setDucked(false);
        const playedShatterWav = audioEngine.playJarBreakSound(1.0);
        if (!playedShatterWav) audioEngine.playGlassShatter();
        spawnGlassShatter();
        if (shatterFlashRef.current) {
          shatterFlashRef.current.style.opacity = '0.95';
        }
      }

      setPhase(nextPhase);
    };

    const tick = (now) => {
      rafId = requestAnimationFrame(tick);
      const dtMs = Math.min(50, now - last);
      last = now;
      const dtSec = dtMs / 1000;
      const paused = activePauseRef.current;
      const st = stateRef.current;

      if (!paused) {
        st.elapsed += dtMs;
        const p = Math.min(1, st.elapsed / Math.max(1, st.duration));

        const starEl = activeStarRef.current;
        const orbEl = balloonOrbRef.current;
        const ringStressEl = stressRingsRef.current;
        const jarWrap = jarWrapRef.current;
        const innerGlow = jarInnerGlowRef.current;
        const cork = corkRef.current;
        const flashEl = burstFlashRef.current;
        const ringEl = burstRingRef.current;

        if (st.phase === 'lift') {
          const ease = 1 - Math.pow(1 - p, 2.2);
          const sx = st.starStart.x + (st.starCenter.x - st.starStart.x) * ease;
          const sy = st.starStart.y + (st.starCenter.y - st.starStart.y) * ease;
          const curveX = Math.sin(p * Math.PI) * (st.seqPos % 2 === 0 ? -16 : 16);
          const x = sx + curveX;
          const y = sy;
          const spin = reduced ? 0 : ease * 210;
          const sc = 0.85 + ease * 0.25;

          if (starEl) {
            starEl.style.opacity = String(Math.min(1, p * 4));
            starEl.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${sc}) rotate(${spin}deg)`;
          }
          if (orbEl) {
            orbEl.style.opacity = '0.28';
            orbEl.style.transform = 'scale(0.65)';
          }
          if (ringStressEl) ringStressEl.style.opacity = '0';
          if (innerGlow) innerGlow.style.opacity = String(0.28 + ease * 0.2);
          if (jarWrap) jarWrap.style.transform = 'translate3d(0, 0, 0) scale(1)';
          if (cork) cork.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';

          // Subtle stardust wake inside the glass
          st.trailTick += dtMs;
          if (!reduced && st.trailTick >= 48) {
            st.trailTick = 0;
            jarParticlesRef.current.push({
              type: 'glitter',
              x: x + (Math.random() - 0.5) * 6,
              y: y + (Math.random() - 0.5) * 6,
              vx: (Math.random() - 0.5) * 0.45,
              vy: 0.25 + Math.random() * 0.4,
              life: 0.85,
              decay: 0.024,
              size: 1.4 + Math.random() * 1.8,
              color: Math.random() > 0.4 ? '#ffe8b0' : '#f9b2cd',
              rot: 0,
              vRot: 0,
              gravity: 0.01,
            });
          }
        } else if (st.phase === 'inflate') {
          if (reduced) {
            if (starEl) {
              starEl.style.opacity = '1';
              starEl.style.transform = `translate3d(${st.starCenter.x}px, ${st.starCenter.y}px, 0) translate(-50%, -50%) scale(1.45)`;
            }
            if (orbEl) orbEl.style.opacity = '0.7';
          } else {
            const m = getBalloonMetrics(p);
            const x = st.starCenter.x + m.vibX;
            const y = st.starCenter.y + m.vibY;

            if (starEl) {
              starEl.style.opacity = '1';
              starEl.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${m.scale * m.stretchX}, ${m.scale * m.stretchY})`;
            }
            // Glossy puffy balloon sphere swells seamlessly around the star!
            if (orbEl) {
              orbEl.style.opacity = String(0.32 + m.puff * 0.68);
              orbEl.style.transform = `scale(${0.65 + m.puff * 0.72})`;
            }
            // Stress shimmer ring during final tremble before burst
            if (ringStressEl) {
              ringStressEl.style.opacity = String(m.tension * (0.45 + 0.55 * Math.sin(p * 120)));
              ringStressEl.style.transform = `scale(${1 + m.tension * 0.35})`;
            }
            // Whole jar fills with luminous golden-pink warmth & subtly trembles!
            if (innerGlow) {
              innerGlow.style.opacity = String(0.45 + m.puff * 0.55);
            }
            if (jarWrap) {
              jarWrap.style.transform = `translate3d(${m.jarShakeX}px, 0, 0) scale(${m.jarScale})`;
            }
            if (cork) {
              cork.style.transform = `translate3d(0, ${-m.tension * 4}px, 0) rotate(${Math.sin(p * 110) * m.tension * 3}deg)`;
            }
          }
        } else if (st.phase === 'pop') {
          // Tiny suspended hush (18%), then POP right inside the glass!
          if (p >= 0.18 && !st.popTriggered) {
            st.popTriggered = true;
            const idx = orderRef.current[Math.min(st.seqPos, notes.length - 1)];
            const col = STAR_COLORS[idx % STAR_COLORS.length];
            const playedBlast = audioEngine.playStarBlastPop();
            if (!playedBlast) audioEngine.playSoftPop();
            spawnInsidePopBurst(st.starCenter.x, st.starCenter.y, col);
            if (starEl) starEl.style.opacity = '0';
            if (ringStressEl) ringStressEl.style.opacity = '0';
          }

          if (st.popTriggered) {
            const bp = (p - 0.18) / 0.82;
            if (flashEl) {
              flashEl.style.left = `${st.starCenter.x}px`;
              flashEl.style.top = `${st.starCenter.y}px`;
              flashEl.style.opacity = String(Math.max(0, 1 - bp * 1.45));
              flashEl.style.transform = `translate(-50%, -50%) scale(${0.8 + bp * 2.2})`;
            }
            if (ringEl) {
              ringEl.style.left = `${st.starCenter.x}px`;
              ringEl.style.top = `${st.starCenter.y}px`;
              ringEl.style.opacity = String(Math.max(0, 1 - bp));
              ringEl.style.transform = `translate(-50%, -50%) scale(${0.4 + bp * 2.6})`;
            }
            // Playful little cork bounce & jar recoil!
            if (cork && !reduced) {
              const bounce = Math.sin(bp * Math.PI) * -10;
              const tilt = Math.sin(bp * Math.PI) * 8;
              cork.style.transform = `translate3d(0, ${bounce}px, 0) rotate(${tilt}deg)`;
            }
            if (jarWrap && !reduced) {
              const recoil = 1 + Math.sin(bp * Math.PI) * 0.035;
              jarWrap.style.transform = `translate3d(0, 0, 0) scale(${recoil})`;
            }
          }
        } else if (st.phase === 'crack') {
          if (starEl) starEl.style.opacity = '0';
          if (innerGlow) innerGlow.style.opacity = String(0.62 + p * 0.38);

          // Slow suspenseful cracks: Stage 1 (0–26%), Stage 2 (26–54%), Stage 3 (54–78%), Final Intense Vibrate (78–100%)
          const nextCrack = p < 0.26 ? 1 : p < 0.54 ? 2 : 3;
          if (nextCrack !== st.crackStage) {
            st.crackStage = nextCrack;
            setCrackStage(nextCrack);
            const playedCrackWav = audioEngine.playJarBreakSound(1.0);
            if (!playedCrackWav) audioEngine.playGlassCrack();
          }

          if (!reduced && jarWrap) {
            let jx = 0;
            let jy = 0;
            let rot = 0;
            let sc = 1;

            if (p < 0.78) {
              // Each crack snap hits with a distinct sharp jolt that shakes & settles!
              const crackStart = nextCrack === 1 ? 0 : nextCrack === 2 ? 0.26 : 0.54;
              const age = Math.max(0, p - crackStart);
              const joltDecay = Math.exp(-age * 16);
              const joltAmp = (nextCrack === 1 ? 5.5 : nextCrack === 2 ? 7.5 : 9.5) * joltDecay;
              // Persistent low rumble grows between snaps
              const baseTremble = nextCrack === 1 ? 0.8 : nextCrack === 2 ? 1.8 : 3.0;
              const amp = baseTremble + joltAmp;

              jx = Math.sin(p * 190) * amp;
              jy = Math.cos(p * 155) * (amp * 0.45);
              rot = Math.sin(p * 145) * (baseTremble * 0.35 + joltAmp * 0.5);
              sc = 1 + nextCrack * 0.014 + joltDecay * 0.025;
            } else {
              // Final 1.15s: explosive high-frequency violent shake just before shattering!
              const k = (p - 0.78) / 0.22;
              const ramp = Math.pow(k, 1.35);
              const amp = 4.2 + ramp * 9.8;
              jx = Math.sin(p * 320) * amp;
              jy = Math.cos(p * 270) * (amp * 0.55);
              rot = Math.sin(p * 260) * (2.2 + ramp * 5.2);
              sc = 1.042 + ramp * 0.068;
            }

            jarWrap.style.transform = `translate3d(${jx}px, ${jy}px, 0) scale(${sc}) rotate(${rot}deg)`;
          }
          if (!reduced && cork) {
            const finalBoost = p >= 0.78 ? (p - 0.78) / 0.22 : 0;
            const lift = p * 6 + finalBoost * 10;
            const rattle = Math.sin(p * (120 + finalBoost * 180)) * (2.5 + finalBoost * 9.5);
            cork.style.transform = `translate3d(0, ${-lift}px, 0) rotate(${rattle}deg)`;
          }
        } else if (st.phase === 'shatter') {
          if (shatterFlashRef.current) {
            // Keep warm bright burst flash peaking smoothly right into the New Year cut!
            shatterFlashRef.current.style.opacity = String(0.75 + Math.sin(p * Math.PI * 0.5) * 0.25);
          }
        } else {
          if (starEl) starEl.style.opacity = '0';
          if (flashEl) flashEl.style.opacity = '0';
          if (ringEl) ringEl.style.opacity = '0';
          if (ringStressEl) ringStressEl.style.opacity = '0';
          if (cork) cork.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
          if (jarWrap) jarWrap.style.transform = 'translate3d(0, 0, 0) scale(1)';
          if (innerGlow) {
            innerGlow.style.opacity = st.phase === 'ending' ? '0.92' : '0.32';
          }
        }

        // Advance ONLY after current phase finishes completely
        if (st.elapsed >= st.duration) {
          if (st.phase === 'lift') enterPhase('inflate');
          else if (st.phase === 'inflate') enterPhase('pop');
          else if (st.phase === 'pop') enterPhase('note');
          else if (st.phase === 'note') enterPhase('read');
          else if (st.phase === 'read') enterPhase('goodbye');
          else if (st.phase === 'goodbye') {
            if (st.seqPos + 1 < notes.length) {
              enterPhase('lift', st.seqPos + 1);
            } else {
              enterPhase('ending');
            }
          } else if (st.phase === 'ending') {
            enterPhase('crack');
          } else if (st.phase === 'crack') {
            enterPhase('shatter');
          } else if (st.phase === 'shatter') {
            onCompleteRef.current?.();
            return;
          }
        }
      }

      // Render snowglobe particles INSIDE the glass jar (bounces softly off inner walls!)
      jCtx.clearRect(0, 0, jw, jh);
      const jList = jarParticlesRef.current;
      const jAlive = [];
      for (let i = 0; i < jList.length; i++) {
        const pt = jList[i];
        if (!paused) {
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.vx *= 0.975;
          pt.vy += pt.gravity;
          // Soft elastic bounce inside the glass chamber walls
          if (pt.x < 12) {
            pt.x = 12;
            pt.vx = Math.abs(pt.vx) * 0.55;
          } else if (pt.x > jw - 12) {
            pt.x = jw - 12;
            pt.vx = -Math.abs(pt.vx) * 0.55;
          }
          if (pt.y > jh - 14) {
            pt.y = jh - 14;
            pt.vy = -Math.abs(pt.vy) * 0.35;
            pt.vx *= 0.85;
          }
          if (pt.y < 10) {
            pt.y = 10;
            pt.vy = Math.abs(pt.vy) * 0.4;
          }
          pt.rot += pt.vRot;
          pt.life -= pt.decay;
        }
        if (pt.life > 0.02) {
          if (pt.type === 'heart') {
            drawMiniHeart(jCtx, pt.x, pt.y, pt.size, pt.color, pt.life);
          } else if (pt.type === 'shard') {
            jCtx.save();
            jCtx.globalAlpha = pt.life;
            jCtx.translate(pt.x, pt.y);
            jCtx.rotate(pt.rot);
            jCtx.fillStyle = pt.color;
            jCtx.beginPath();
            jCtx.moveTo(0, -pt.size);
            jCtx.lineTo(pt.size * 0.55, pt.size * 0.45);
            jCtx.lineTo(-pt.size * 0.6, pt.size * 0.25);
            jCtx.closePath();
            jCtx.fill();
            jCtx.restore();
          } else {
            jCtx.globalAlpha = pt.life;
            jCtx.fillStyle = pt.color;
            jCtx.beginPath();
            jCtx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            jCtx.fill();
          }
          jAlive.push(pt);
        }
      }
      jCtx.globalAlpha = 1;
      jarParticlesRef.current = jAlive;

      // Render sky particles: stardust returning into jar + shattering glass shards!
      sCtx.clearRect(0, 0, sw, sh);
      const sList = skyParticlesRef.current;
      const sAlive = [];
      for (let i = 0; i < sList.length; i++) {
        const pt = sList[i];
        if (pt.type === 'glassShard') {
          if (!paused) {
            pt.x += pt.vx;
            pt.y += pt.vy;
            pt.vx *= 0.992;
            pt.vy += pt.gravity;
            pt.rot += pt.vRot;
            pt.life -= pt.decay;
          }
          if (pt.life > 0.02 && pt.y < sh + 80) {
            sCtx.save();
            sCtx.globalAlpha = Math.max(0, pt.life);
            sCtx.translate(pt.x, pt.y);
            sCtx.rotate(pt.rot);
            sCtx.beginPath();
            pt.pts.forEach((p, idx) => {
              if (idx === 0) sCtx.moveTo(p.x, p.y);
              else sCtx.lineTo(p.x, p.y);
            });
            sCtx.closePath();
            sCtx.fillStyle = pt.tint;
            sCtx.fill();
            sCtx.lineWidth = 1.2;
            sCtx.strokeStyle = pt.edge;
            sCtx.stroke();
            sCtx.restore();
            sAlive.push(pt);
          }
          continue;
        }

        if (pt.type === 'burstSpark') {
          if (!paused) {
            pt.x += pt.vx;
            pt.y += pt.vy;
            pt.vx *= 0.97;
            pt.vy += pt.gravity;
            pt.life -= pt.decay;
          }
          if (pt.life > 0.02) {
            sCtx.globalAlpha = Math.max(0, pt.life);
            sCtx.fillStyle = pt.color;
            sCtx.beginPath();
            sCtx.arc(pt.x, pt.y, pt.size * pt.life, 0, Math.PI * 2);
            sCtx.fill();
            sAlive.push(pt);
          }
          continue;
        }

        if (!paused) pt.t += dtSec * pt.speed;
        if (pt.t < 0) {
          sAlive.push(pt);
          continue;
        }
        if (pt.t <= 1) {
          const ease = pt.t * pt.t * (3 - 2 * pt.t);
          const px = qBezier(pt.sx, pt.cx, pt.tx, ease);
          const py = qBezier(pt.sy, pt.cy, pt.ty, ease);
          sCtx.globalAlpha = 1 - Math.pow(pt.t, 3);
          sCtx.fillStyle = pt.color;
          sCtx.beginPath();
          sCtx.arc(px, py, pt.size * (1 - pt.t * 0.45), 0, Math.PI * 2);
          sCtx.fill();
          sAlive.push(pt);
        }
      }
      sCtx.globalAlpha = 1;
      skyParticlesRef.current = sAlive;
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      // Only stop jar_breaks.wav early if user leaves before shatter finishes
      audioEngine.stopStarBlastSound();
      if (stateRef.current.phase !== 'shatter') {
        audioEngine.stopJarBreakSound();
      }
      jarParticlesRef.current = [];
      skyParticlesRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  const originOffsetX = stateRef.current.burstViewport.x - window.innerWidth / 2;
  const originOffsetY = stateRef.current.burstViewport.y - window.innerHeight / 2;

  const progress = Math.min(
    notes.length,
    phase === 'ending' || phase === 'crack' || phase === 'shatter'
      ? notes.length
      : seqPos + (phase === 'note' || phase === 'read' || phase === 'goodbye' ? 1 : 0)
  );

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-5 pt-20 pb-24"
    >
      {/* Sky canvas for stardust returning into jar & full-screen shattered glass shards */}
      <canvas ref={skyCanvasRef} className="pointer-events-none fixed inset-0 z-20 h-full w-full" />

      {/* Warm luminous flash when the empty jar shatters */}
      <div
        ref={shatterFlashRef}
        className="pointer-events-none fixed inset-0 z-30 opacity-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(255, 250, 232, 0.92) 0%, rgba(247, 168, 196, 0.45) 38%, rgba(20, 8, 38, 0.25) 75%, transparent 100%)',
        }}
      />

      {/* Clean Header — stars stay safely INSIDE the jar below, never overlapping title! */}
      <div className="relative z-10 text-center">
        <h2 className="font-handwritten text-gradient-rose text-3xl sm:text-4xl">
          {CONTENT.scene6.heading}
        </h2>
        <p className="mt-1 text-sm text-[#f7dde7]/78">{CONTENT.scene6.subtitle}</p>
      </div>

      {/* Central Jewel-like Glowing Glass Jar (hides cleanly upon shattering into glass shards!) */}
      <div className="relative z-10 my-auto flex flex-col items-center">
        <div
          ref={jarWrapRef}
          className={`relative flex h-[288px] w-[224px] items-center justify-center transition-opacity duration-150 will-change-transform sm:h-[318px] sm:w-[244px] ${
            phase === 'shatter' ? 'opacity-0' : 'opacity-100'
          }`}
        >
          {/* Ambient golden-rose outer glow */}
          <div
            className="animate-pulse-halo pointer-events-none absolute -inset-4 rounded-full transition-all duration-700"
            style={{
              background:
                phase === 'ending' || jarReturnGlow || phase === 'pop'
                  ? 'radial-gradient(circle, rgba(255, 224, 152, 0.52) 0%, rgba(247, 168, 196, 0.28) 46%, transparent 72%)'
                  : 'radial-gradient(circle, rgba(245, 216, 168, 0.34) 0%, rgba(247, 168, 196, 0.16) 48%, transparent 72%)',
            }}
          />

          {/* Bouncy Cork Stopper */}
          <div
            ref={corkRef}
            className="absolute top-[10px] z-20 h-9 w-[102px] origin-bottom rounded-t-[14px] border border-[#f5d8a8]/45 will-change-transform"
            style={{
              background:
                'linear-gradient(180deg, #caa07e 0%, #9b7052 58%, #775139 100%)',
              boxShadow:
                'inset 0 2px 4px rgba(255,240,214,0.3), 0 6px 14px rgba(0,0,0,0.45)',
            }}
          />

          {/* Silky Rose-Gold Ribbon Collar */}
          <div
            className="absolute top-[38px] z-20 h-4 w-[134px] rounded-full border border-[#fff2e8]/55"
            style={{
              background: 'linear-gradient(90deg, #d86e99 0%, #f5d8a8 48%, #d86e99 100%)',
              boxShadow: '0 3px 12px rgba(247, 168, 196, 0.5)',
            }}
          />

          {/* Glass Jar Body (clips rising star, balloon glow & bouncing snowglobe shards INSIDE!) */}
          <div
            ref={jarBodyRef}
            className="relative mt-9 h-[236px] w-[196px] overflow-hidden rounded-[48px_48px_56px_56px] border border-white/40 sm:h-[260px] sm:w-[214px]"
            style={{
              background:
                'linear-gradient(150deg, rgba(255,244,236,0.2) 0%, rgba(247,168,196,0.09) 42%, rgba(245,216,168,0.16) 100%)',
              boxShadow:
                'inset 0 0 42px rgba(245, 216, 168, 0.22), inset 10px 0 22px rgba(255,255,255,0.16), inset -8px -12px 26px rgba(18,6,34,0.35), 0 26px 64px rgba(4,1,14,0.68)',
              backdropFilter: 'blur(7px)',
              WebkitBackdropFilter: 'blur(7px)',
            }}
          >
            {/* Dynamic inner chamber warmth reacting to balloon inflation & pop */}
            <div
              ref={jarInnerGlowRef}
              className="pointer-events-none absolute inset-0 opacity-30 transition-opacity duration-200"
              style={{
                background: `radial-gradient(circle at 50% 38%, rgba(255, 244, 214, 0.72) 0%, ${currentStarColor}55 44%, transparent 76%)`,
              }}
            />

            {/* Resting Origami Paper Stars inside lower jar (each popped star disappears completely!) */}
            {restingStars.map((st, i) => {
              const isCurrentStar = i === currentNoteIndex;
              const alreadyBurst =
                phase === 'ending' ||
                phase === 'crack' ||
                phase === 'shatter' ||
                orderRef.current.slice(0, seqPos).includes(i) ||
                (isCurrentStar &&
                  (phase === 'lift' ||
                    phase === 'inflate' ||
                    phase === 'pop' ||
                    phase === 'note' ||
                    phase === 'read' ||
                    phase === 'goodbye'));

              if (alreadyBurst) return null;

              return (
                <motion.div
                  key={i}
                  initial={false}
                  animate={{
                    y: [0, -4, 0],
                    opacity: 0.96,
                    scale: 1,
                    rotate: [st.rot, st.rot + 6, st.rot],
                  }}
                  transition={{
                    duration: 3 + (i % 3) * 0.7,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: i * 0.2,
                  }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${st.left}%`, top: `${st.top}%` }}
                >
                  <svg
                    viewBox="0 0 28 28"
                    className="h-7 w-7"
                    style={{ filter: `drop-shadow(0 0 8px ${st.color})` }}
                  >
                    <path
                      fill={st.color}
                      d="M14 2 L17.6 10.2 L26.5 11 L19.8 16.9 L21.7 25.5 L14 20.9 L6.3 25.5 L8.2 16.9 L1.5 11 L10.4 10.2 Z"
                    />
                  </svg>
                </motion.div>
              );
            })}

            {/* The Star Inflating Like a Puffy Balloon INSIDE the Glass Jar */}
            <div
              ref={activeStarRef}
              className="pointer-events-none absolute top-0 left-0 z-10 h-11 w-11 opacity-0 will-change-transform"
            >
              {/* Glossy puffy air-filled balloon orb with specular sheen */}
              <div
                ref={balloonOrbRef}
                className="absolute -inset-2.5 rounded-full opacity-25"
                style={{
                  background: `radial-gradient(circle at 34% 28%, rgba(255,255,255,0.95) 0%, ${currentStarColor} 42%, rgba(255,196,218,0.45) 72%, transparent 90%)`,
                  boxShadow: `0 0 26px ${currentStarColor}, inset 0 -6px 12px rgba(255,244,228,0.45)`,
                }}
              />
              {/* Vibrating pre-pop pressure shimmer ring */}
              <div
                ref={stressRingsRef}
                className="absolute -inset-4 rounded-full border border-dashed border-[#fff2c6]/85 opacity-0"
              />
              {/* The origami star itself swelling inside */}
              <svg
                viewBox="0 0 28 28"
                className="relative h-full w-full"
                style={{ filter: `drop-shadow(0 0 12px ${currentStarColor})` }}
              >
                <defs>
                  <radialGradient id={`starFill-${currentNoteIndex}`} cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#fffdf6" />
                    <stop offset="55%" stopColor={currentStarColor} />
                    <stop offset="100%" stopColor="#f598ba" />
                  </radialGradient>
                </defs>
                <path
                  fill={`url(#starFill-${currentNoteIndex})`}
                  d="M14 2 L17.6 10.2 L26.5 11 L19.8 16.9 L21.7 25.5 L14 20.9 L6.3 25.5 L8.2 16.9 L1.5 11 L10.4 10.2 Z"
                />
              </svg>
            </div>

            {/* Burst Flash & Shockwave Ring INSIDE the Jar */}
            <div
              ref={burstFlashRef}
              className="pointer-events-none absolute z-20 h-20 w-20 rounded-full opacity-0"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,254,244,0.98) 0%, rgba(247,168,196,0.6) 44%, transparent 74%)',
              }}
            />
            <div
              ref={burstRingRef}
              className="pointer-events-none absolute z-20 h-16 w-16 rounded-full border-2 border-[#ffebb8] opacity-0 shadow-[0_0_24px_rgba(255,222,150,0.9)]"
            />

            {/* Snowglobe Canvas Particles bouncing INSIDE the glass walls */}
            <canvas
              ref={jarCanvasRef}
              className="pointer-events-none absolute inset-0 z-20 h-full w-full"
            />

            {/* Glass front specular highlights for true depth */}
            <div className="pointer-events-none absolute top-4 left-4 z-30 h-40 w-3.5 rounded-full bg-gradient-to-b from-white/50 via-white/12 to-transparent blur-[1px]" />
            <div className="pointer-events-none absolute top-10 right-3.5 z-30 h-20 w-1.5 rounded-full bg-gradient-to-b from-white/25 to-transparent blur-[1px]" />
            <div className="pointer-events-none absolute inset-x-6 bottom-2.5 z-30 h-3 rounded-full bg-white/12 blur-[3px]" />

            {/* Progressive Glowing Glass Cracks when the Jar is Empty */}
            {crackStage > 0 && phase !== 'shatter' && (
              <svg
                viewBox="0 0 200 240"
                className="pointer-events-none absolute inset-0 z-40 h-full w-full"
                style={{
                  filter:
                    'drop-shadow(0 0 6px rgba(255, 244, 214, 0.95)) drop-shadow(0 0 12px rgba(247, 168, 196, 0.65))',
                }}
              >
                {/* Stage 1: first sharp diagonal fracture */}
                <path
                  d="M98 112 L84 82 L94 48 M98 112 L120 132 L114 166"
                  fill="none"
                  stroke="#fffaf0"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Stage 2: spider-web cracks racing toward both glass walls */}
                {crackStage >= 2 && (
                  <path
                    d="M84 82 L44 68 L18 76 M98 112 L62 128 L24 118 M120 132 L162 114 L188 122 M114 166 L146 202 L168 220"
                    fill="none"
                    stroke="#fff9ee"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {/* Stage 3: dense radiant fracture network just before shattering */}
                {crackStage >= 3 && (
                  <path
                    d="M94 48 L128 24 M94 48 L66 20 M62 128 L46 178 L22 204 M162 114 L148 72 L176 48 M98 112 L92 162 L76 224 M114 166 L138 158 L178 176"
                    fill="none"
                    stroke="#fffef6"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {/* Radiant golden fracture core glow */}
                <circle
                  cx="98"
                  cy="112"
                  r={crackStage === 1 ? 10 : crackStage === 2 ? 18 : 28}
                  fill="rgba(255, 246, 214, 0.34)"
                />
              </svg>
            )}
          </div>
        </div>

        {/* Secret golden star unlock badge (hint line hidden per request) */}
        {CONTENT.features.enableHiddenStars && secretUnlocked && (
          <div className="mt-3">
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={() => {
                audioEngine.playStarFound();
                setSecretOpen(true);
              }}
              className="glow-btn flex min-h-[44px] items-center gap-2 rounded-full px-5 text-sm text-[#fff6dc]"
            >
              <Sparkles className="h-4 w-4 text-[#ffd86b]" />
              <span>{CONTENT.scene6.secretUnlockedLabel}</span>
            </motion.button>
          </div>
        )}
      </div>

      {/* Bottom warm caption */}
      <div className="relative z-10 flex min-h-[54px] flex-col items-center justify-center px-2 text-center">
        <AnimatePresence mode="wait">
          {phase === 'ending' || phase === 'crack' ? (
            <motion.p
              key="ending-msg"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75 }}
              className="font-handwritten text-gradient-rose text-glow-gold text-[28px] leading-snug sm:text-[34px]"
            >
              Aur bhi bohat kuch hai kehne ko... ❤️
            </motion.p>
          ) : phase === 'shatter' ? null : (
            <motion.p
              key={`cue-${phase === 'read' ? 'hold' : 'watch'}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.74 }}
              className="text-xs tracking-[0.14em] text-[#f5d8a8]"
            >
              {isHolding
                ? 'Paused while you hold ✨'
                : phase === 'read'
                  ? 'Press & hold note to pause'
                  : 'Watch each star glow inside...'}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Folded Paper Note springing smoothly OUT of the burst inside the jar */}
      <AnimatePresence mode="wait">
        {(phase === 'note' || phase === 'read' || phase === 'goodbye') && (
          <motion.div
            key={`active-note-${seqPos}`}
            className="perspective-1200 fixed inset-0 z-30 flex items-center justify-center px-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0.35 : 0.25 }}
            style={{ pointerEvents: phase === 'read' ? 'auto' : 'none' }}
          >
            <div className="pointer-events-none absolute inset-0 bg-[#070214]/42 backdrop-blur-[2px]" />

            <div className="relative flex w-full max-w-[340px] items-center justify-center">
              {/* Goodbye Effect: Butterflies */}
              {phase === 'goodbye' && !reduced && currentGoodbyeMode === 'butterflies' && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  {butterflies.map((b) => (
                    <motion.svg
                      key={b.id}
                      viewBox="0 0 28 24"
                      initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
                      animate={{
                        x: b.tx,
                        y: b.ty,
                        scale: b.scale,
                        opacity: [0, 1, 1, 0],
                        rotate: b.rot,
                      }}
                      transition={{ duration: 1.1, delay: b.delay, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute h-6 w-7"
                    >
                      <path d="M14 12 C8 2, 1 4, 3 12 C5 17, 11 16, 14 12 Z" fill={b.color} />
                      <path d="M14 12 C20 2, 27 4, 25 12 C23 17, 17 16, 14 12 Z" fill={b.color} opacity="0.92" />
                    </motion.svg>
                  ))}
                </div>
              )}

              {/* Goodbye Effect: Rose Petals */}
              {phase === 'goodbye' && !reduced && currentGoodbyeMode === 'petals' && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  {petals.map((pt) => (
                    <motion.span
                      key={pt.id}
                      initial={{ x: pt.sx, y: pt.sy, scale: pt.scale * 0.7, opacity: 0.95, rotate: 0 }}
                      animate={{
                        x: pt.tx,
                        y: pt.ty,
                        scale: pt.scale * 1.15,
                        opacity: 0,
                        rotate: pt.rot,
                      }}
                      transition={{ duration: 1.12, delay: pt.delay, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute h-4 w-3.5"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, #fff2f6, ${pt.color})`,
                        borderRadius: '65% 35% 65% 35%',
                        boxShadow: '0 0 8px rgba(247,168,196,0.45)',
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Unfolding Handwritten Note Card */}
              <motion.div
                onPointerDown={() => phase === 'read' && setIsHolding(true)}
                onPointerUp={() => setIsHolding(false)}
                onPointerCancel={() => setIsHolding(false)}
                onPointerLeave={() => setIsHolding(false)}
                initial={
                  reduced
                    ? { opacity: 0 }
                    : {
                        x: originOffsetX,
                        y: originOffsetY,
                        scale: 0.14,
                        rotateX: -76,
                        rotateZ: -8,
                        opacity: 0.35,
                      }
                }
                animate={
                  phase === 'goodbye'
                    ? reduced
                      ? { opacity: 0 }
                      : currentGoodbyeMode === 'heart'
                        ? {
                            scale: [1, 0.45, 0.28],
                            y: [0, -18, -220],
                            opacity: [1, 0.9, 0],
                            rotateZ: [0, 8, -4],
                            borderRadius: ['24px', '999px', '999px'],
                          }
                        : {
                            scale: 0.86,
                            opacity: 0,
                            y: currentGoodbyeMode === 'stardust' ? 40 : -14,
                            filter: 'blur(6px)',
                          }
                    : {
                        x: 0,
                        y: phase === 'read' && !reduced && !isHolding ? [0, -6, 0] : 0,
                        scale: isHolding ? 1.02 : 1,
                        rotateX: 0,
                        rotateZ: 0,
                        opacity: 1,
                        filter: 'blur(0px)',
                      }
                }
                transition={
                  phase === 'goodbye'
                    ? { duration: reduced ? 0.5 : 1.05, ease: [0.22, 1, 0.36, 1] }
                    : phase === 'read' && !reduced && !isHolding
                      ? { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }
                      : { duration: reduced ? 0.4 : 0.88, ease: [0.22, 1, 0.36, 1] }
                }
                className="letter-paper relative flex w-full cursor-pointer flex-col items-center rounded-3xl border border-[#f5d8a8]/75 px-7 py-8 text-center select-none will-change-transform"
                style={{
                  transformStyle: 'preserve-3d',
                  boxShadow: isHolding
                    ? '0 24px 70px rgba(6,2,18,0.72), 0 0 42px rgba(245,216,168,0.48)'
                    : '0 24px 70px rgba(6,2,18,0.68), 0 0 34px rgba(247,168,196,0.22)',
                }}
              >
                {phase === 'goodbye' && currentGoodbyeMode === 'heart' && !reduced ? (
                  <Heart className="h-14 w-14 fill-[#f58ab4] text-[#ffe1a6] drop-shadow-[0_0_24px_rgba(247,168,196,0.9)]" />
                ) : (
                  <>
                    <Heart className="mb-3 h-5 w-5 fill-[#c95c7c] text-[#c95c7c]" />
                    <p className="font-handwritten mt-2 text-[29px] leading-snug text-[#421b2f] sm:text-[31px]">
                      {currentNoteText}
                    </p>
                  </>
                )}
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Secret golden star modal (feature kept intact!) */}
      <AnimatePresence>
        {secretOpen && (
          <motion.div
            key="secret-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setSecretOpen(false)}
            className="fixed inset-0 z-40 flex items-center justify-center bg-[#060212]/72 px-5 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 12 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex w-full max-w-[340px] flex-col items-center rounded-3xl border border-[#ffd86b]/70 bg-gradient-to-br from-[#35204d] via-[#4a2658] to-[#28133d] px-7 py-9 text-center shadow-[0_0_60px_rgba(255,216,107,0.38)]"
            >
              <button
                type="button"
                onClick={() => setSecretOpen(false)}
                aria-label="Close secret note"
                className="absolute top-2.5 right-2.5 flex h-[44px] w-[44px] items-center justify-center rounded-full text-[#ffe6a6] transition hover:bg-white/10 active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>

              <Sparkles className="mb-3 h-7 w-7 text-[#ffd86b]" />
              <p className="text-[11px] tracking-[0.2em] text-[#ffd86b] uppercase">
                Secret Golden Note
              </p>
              <p className="font-handwritten mt-4 text-[29px] leading-snug text-[#fff3d2] sm:text-[31px]">
                {CONTENT.scene6.secretNote}
              </p>
              <button
                type="button"
                onClick={() => setSecretOpen(false)}
                className="glow-btn mt-7 min-h-[44px] rounded-full px-6 text-sm text-[#fff8e4]"
              >
                Continue
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
