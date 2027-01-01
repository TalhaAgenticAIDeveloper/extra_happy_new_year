import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { ArrowRight, Heart } from 'lucide-react';
import { CONTENT } from '../content.js';
import { audioEngine } from '../engine/audioEngine.js';

/**
 * Elegant fountain pen SVG (NO hand — pure luxury stationery pen).
 * Nib tip is precisely at (5, 51) so it rides directly on the active letter being written.
 */
function FountainPen({ visible, onDark = false }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.span
          aria-hidden="true"
          initial={{ opacity: 0, x: 10, y: -14, rotate: -10 }}
          animate={{
            opacity: 1,
            x: [0, 1.8, -0.4, 1.2, 0],
            y: [0, -2.8, 0.4, -1.8, 0],
            rotate: [-3, 3.5, -1.5, 2.5, -3],
          }}
          exit={{ opacity: 0, x: 16, y: -22, rotate: -14, transition: { duration: 0.65, ease: 'easeOut' } }}
          transition={{
            opacity: { duration: 0.35 },
            x: { duration: 0.46, repeat: Infinity, ease: 'easeInOut' },
            y: { duration: 0.42, repeat: Infinity, ease: 'easeInOut' },
            rotate: { duration: 0.48, repeat: Infinity, ease: 'easeInOut' },
          }}
          className="pointer-events-none absolute z-30 select-none"
          style={{
            left: '-5px',
            bottom: '-2px',
            width: '44px',
            height: '44px',
            transformOrigin: '5px 39px',
            filter: onDark
              ? 'drop-shadow(0 0 10px rgba(255, 220, 168, 0.6)) drop-shadow(0 2px 6px rgba(10, 2, 20, 0.65))'
              : 'drop-shadow(2px 4px 6px rgba(48, 16, 34, 0.28))',
          }}
        >
          {/* Tiny warm ink-tip sparkle gliding on the paper */}
          <span
            className="absolute bottom-[1px] left-[2px] h-2 w-2 rounded-full"
            style={{
              background: 'radial-gradient(circle, #fff3cc 0%, #f5b4ca 55%, transparent 100%)',
              boxShadow: '0 0 8px rgba(245, 200, 140, 0.9)',
            }}
          />
          <svg viewBox="0 0 56 56" className="h-full w-full overflow-visible">
            <defs>
              <linearGradient id={onDark ? 'penBarrelLight' : 'penBarrel'} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={onDark ? '#f8c6d8' : '#6f2847'} />
                <stop offset="45%" stopColor={onDark ? '#d984a7' : '#42152c'} />
                <stop offset="100%" stopColor={onDark ? '#9a4f78' : '#260a1b'} />
              </linearGradient>
              <linearGradient id={onDark ? 'penGoldLight' : 'penGold'} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff2cf" />
                <stop offset="50%" stopColor="#dfb168" />
                <stop offset="100%" stopColor="#9e6d36" />
              </linearGradient>
              <linearGradient id={onDark ? 'penNibLight' : 'penNib'} x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ffe7b5" />
                <stop offset="55%" stopColor="#d9aa65" />
                <stop offset="100%" stopColor="#a37039" />
              </linearGradient>
            </defs>

            {/* Tapered lacquer barrel */}
            <path
              d="M47 4 C51 4 53 7 52 10 L23 39 L17 33 L46 4 Z"
              fill={onDark ? 'url(#penBarrelLight)' : 'url(#penBarrel)'}
              stroke={onDark ? '#ffe8cf' : '#8c3b5e'}
              strokeWidth="0.6"
            />
            {/* Soft glossy barrel highlight */}
            <path
              d="M45 7 L21 31"
              stroke={onDark ? 'rgba(255, 250, 240, 0.72)' : 'rgba(255, 232, 238, 0.42)'}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {/* Champagne-gold cap ring */}
            <path
              d="M36.5 13.5 L42.5 19.5"
              stroke={onDark ? 'url(#penGoldLight)' : 'url(#penGold)'}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            {/* Gold pocket clip */}
            <path
              d="M48 6 L37 17"
              stroke={onDark ? 'url(#penGoldLight)' : 'url(#penGold)'}
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            {/* Gold grip collar */}
            <path
              d="M17 33 L23 39 L19.5 42.5 L13.5 36.5 Z"
              fill={onDark ? 'url(#penGoldLight)' : 'url(#penGold)'}
            />
            {/* Pointed gold fountain nib */}
            <path
              d="M13.5 36.5 L19.5 42.5 L13 48.2 L5.5 50.5 L7.8 43 Z"
              fill={onDark ? 'url(#penNibLight)' : 'url(#penNib)'}
              stroke="#7e5326"
              strokeWidth="0.6"
            />
            {/* Nib ink slit & breather hole */}
            <line x1="6.4" y1="49.6" x2="13.5" y2="42.5" stroke="#3c1b1f" strokeWidth="0.85" />
            <circle cx="14" cy="42" r="1.25" fill="#3c1b1f" />
          </svg>
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/**
 * Unstoppable handwritten pen-writer (zero tap-to-skip, zero freeze on mobile touches).
 * Always writes smoothly to completion, then fades out the fountain pen.
 */
export function PenLetterWriter({ text, speedMs = 38, active = false, paused = false, onDark = false, onProgress, onComplete }) {
  const [count, setCount] = useState(0);
  const doneRef = useRef(false);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  onProgressRef.current = onProgress;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!active || paused || doneRef.current) return;
    if (count >= text.length) {
      doneRef.current = true;
      onCompleteRef.current?.();
      return;
    }

    const ch = text[count];
    let delay = speedMs;
    if (ch === '\n') delay = speedMs * 4.4;
    else if (ch === '.' || ch === '!' || ch === '?') delay = speedMs * 4.8;
    else if (ch === ',') delay = speedMs * 2.4;

    const timer = setTimeout(() => {
      const next = count + 1;
      setCount(next);
      onProgressRef.current?.(next / Math.max(1, text.length));
      if (next >= text.length && !doneRef.current) {
        doneRef.current = true;
        onCompleteRef.current?.();
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [active, paused, count, text, speedMs]);

  const displayed = text.slice(0, count);
  const isWriting = active && count < text.length;

  return (
    <span className="whitespace-pre-wrap">
      {displayed}
      <span className="relative inline-block h-[1em] w-0 align-baseline">
        <FountainPen visible={isWriting} onDark={onDark} />
      </span>
    </span>
  );
}

export default function Scene3Letter({ isPaused, onComplete, onMarkReady }) {
  // stages: 'sealed' -> 'cracking' -> 'opening' -> 'reading' -> 'petals'
  const [stage, setStage] = useState('sealed');
  const [showHint, setShowHint] = useState(false);
  const [typingDone, setTypingDone] = useState(false);

  const stageRef = useRef('sealed');
  stageRef.current = stage;
  const openTimersRef = useRef([]);
  const tlRef = useRef(null);
  const sealLeftRef = useRef(null);
  const sealRightRef = useRef(null);
  const flapRef = useRef(null);
  const scrollBoxRef = useRef(null);

  const petals = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        left: `${(i * 23 + 4) % 94}%`,
        size: 10 + (i % 4) * 4,
        dur: `${8 + (i % 5) * 1.8}s`,
        delay: `${(i % 7) * 1.1}s`,
        dx: `${(i % 2 === 0 ? 1 : -1) * (24 + (i % 4) * 18)}px`,
        rot: `${180 + (i % 5) * 75}deg`,
        tint: i % 3 === 0 ? '#f4a2b8' : i % 2 === 0 ? '#d95f85' : '#f7cbd6',
      })),
    []
  );

  // Burst petals used for the exit transition into Scene 4 (night garden)
  const exitPetals = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        x: (Math.random() - 0.5) * 160,
        y: (Math.random() - 0.5) * 200,
        tx: 160 + Math.random() * 260,
        ty: (Math.random() - 0.5) * 260 - 40,
        rot: Math.random() * 360,
        scale: 0.7 + Math.random() * 0.9,
        color: i % 3 === 0 ? '#f7b8cc' : i % 2 === 0 ? '#d95b84' : '#f5d8a8',
      })),
    []
  );

  // Cleanup any pending timers or GSAP timeline cleanly on unmount
  useEffect(() => {
    return () => {
      openTimersRef.current.forEach(clearTimeout);
      tlRef.current?.kill();
    };
  }, []);

  // Gentle 8-second hint if envelope stays closed
  useEffect(() => {
    if (stage !== 'sealed' || isPaused) return;
    const t = setTimeout(() => setShowHint(true), CONTENT.features.hintDelaySeconds * 1000);
    return () => clearTimeout(t);
  }, [stage, isPaused]);

  // Smooth auto-scroll inside the paper so the moving fountain pen stays in view
  const handleTypingProgress = () => {
    const el = scrollBoxRef.current;
    if (!el) return;
    if (el.scrollHeight > el.clientHeight) {
      el.scrollTop = el.scrollHeight;
    }
  };

  // Trigger wax crack + 3D flap open + guaranteed transition to 'reading' (never gets stuck on mobile!)
  const handleOpenEnvelope = () => {
    if (stageRef.current !== 'sealed') return;
    stageRef.current = 'cracking';
    setShowHint(false);
    setStage('cracking');
    audioEngine.playEnvelopeCrack();

    tlRef.current?.kill();
    const tl = gsap.timeline();
    tlRef.current = tl;

    if (sealLeftRef.current && sealRightRef.current) {
      tl.to(sealLeftRef.current, {
        x: -18,
        y: 12,
        rotation: -28,
        opacity: 0,
        duration: 0.6,
        ease: 'power2.out',
      }).to(
        sealRightRef.current,
        {
          x: 18,
          y: 14,
          rotation: 26,
          opacity: 0,
          duration: 0.6,
          ease: 'power2.out',
        },
        '<'
      );
    }

    if (flapRef.current) {
      tl.to(
        flapRef.current,
        {
          rotateX: 180,
          duration: 0.9,
          ease: 'power2.inOut',
        },
        0.58
      );
    }

    // Rock-solid timer progression guarantees mobile ALWAYS reaches 'reading' and finishes writing!
    openTimersRef.current.forEach(clearTimeout);
    openTimersRef.current = [
      setTimeout(() => {
        if (stageRef.current === 'cracking') {
          stageRef.current = 'opening';
          setStage('opening');
          audioEngine.playPaperUnfold();
        }
      }, 580),
      setTimeout(() => {
        if (stageRef.current !== 'petals') {
          stageRef.current = 'reading';
          setStage('reading');
        }
      }, 1700),
    ];
  };

  // Play writing_sound.mp3 alongside theme.mp3 ONLY while the pen is actively writing the letter
  useEffect(() => {
    if (stage === 'reading' && !typingDone) {
      audioEngine.playWritingSound();
      return () => {
        audioEngine.stopWritingSound(420);
      };
    }
    audioEngine.stopWritingSound(420);
  }, [stage, typingDone]);

  // After typing finishes, show the Continue button and gently enable auto-advance
  useEffect(() => {
    if (!typingDone) return;
    onMarkReady?.();
  }, [typingDone, onMarkReady]);

  const handleTransitionOut = () => {
    if (stageRef.current === 'petals' || !typingDone) return;
    stageRef.current = 'petals';
    audioEngine.playSoftChime(587.33);
    setStage('petals');
    openTimersRef.current.push(setTimeout(() => onComplete?.(), 1350));
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-4 pt-16 pb-24">
      {/* Drifting ambient rose petals */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {petals.map((p) => (
          <span
            key={p.id}
            style={{
              left: p.left,
              width: p.size,
              height: p.size * 1.25,
              background: `radial-gradient(circle at 30% 30%, #ffe8ef, ${p.tint})`,
              borderRadius: '65% 35% 65% 35% / 55% 45% 55% 45%',
              '--dx': p.dx,
              '--rot': p.rot,
              animation: `driftPetal ${p.dur} linear ${p.delay} infinite`,
              opacity: 0,
            }}
            className="absolute top-0 shadow-[0_0_8px_rgba(247,168,196,0.28)]"
          />
        ))}
      </div>

      {/* Transition petal explosion blowing into the garden */}
      <AnimatePresence>
        {stage === 'petals' && (
          <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center overflow-hidden">
            {exitPetals.map((ep) => (
              <motion.span
                key={ep.id}
                initial={{ x: ep.x, y: ep.y, opacity: 0.95, scale: ep.scale, rotate: 0 }}
                animate={{ x: ep.tx, y: ep.ty, opacity: 0, scale: ep.scale * 1.25, rotate: ep.rot }}
                transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
                className="absolute h-4 w-3.5"
                style={{
                  background: `radial-gradient(circle at 30% 30%, #fff0f4, ${ep.color})`,
                  borderRadius: '65% 35% 65% 35%',
                  boxShadow: '0 0 10px rgba(247,168,196,0.45)',
                }}
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* ENVELOPE STAGE */}
      <AnimatePresence>
        {(stage === 'sealed' || stage === 'cracking' || stage === 'opening') && (
          <motion.div
            key="envelope-wrap"
            initial={{ opacity: 0, scale: 0.85, y: 26 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 50, transition: { duration: 0.55 } }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-20 flex flex-col items-center"
          >
            <p className="font-handwritten text-gradient-rose mb-7 text-2xl sm:text-3xl">
              {CONTENT.scene3.envelopePrompt}
            </p>

            {/* Floating 3D Envelope */}
            <div className="animate-float-slow perspective-1200 relative">
              <button
                type="button"
                onClick={handleOpenEnvelope}
                aria-label="Open love letter envelope"
                className="preserve-3d relative block h-[200px] w-[300px] cursor-pointer rounded-xl focus:outline-none sm:h-[224px] sm:w-[336px]"
                style={{
                  boxShadow:
                    '0 28px 70px rgba(5, 1, 16, 0.7), 0 0 42px rgba(247, 168, 196, 0.25)',
                  touchAction: 'manipulation',
                  WebkitTapHighlightColor: 'transparent',
                }}
              >
                {/* Back base of envelope */}
                <div
                  className="absolute inset-0 rounded-xl"
                  style={{
                    background: 'linear-gradient(155deg, #f3e1d6 0%, #e4c4be 60%, #d3a7a8 100%)',
                    border: '1px solid rgba(255, 244, 232, 0.55)',
                  }}
                />

                {/* Inner rising letter peek */}
                <div
                  className="absolute inset-x-4 top-4 bottom-3 rounded-lg transition-transform duration-700"
                  style={{
                    background: 'linear-gradient(180deg, #fffaf4 0%, #f7e6de 100%)',
                    transform: stage === 'opening' ? 'translateY(-48px)' : 'translateY(0)',
                    boxShadow: '0 4px 18px rgba(60, 20, 40, 0.16)',
                  }}
                >
                  <div className="mt-6 flex flex-col items-center gap-2 px-6 opacity-45">
                    <span className="h-[1.5px] w-2/3 rounded-full bg-[#b66e85]" />
                    <span className="h-[1.5px] w-5/6 rounded-full bg-[#b66e85]" />
                    <span className="h-[1.5px] w-1/2 rounded-full bg-[#b66e85]" />
                  </div>
                </div>

                {/* Envelope side folds */}
                <div
                  className="pointer-events-none absolute inset-0 rounded-xl"
                  style={{
                    background: 'linear-gradient(135deg, #ecd2c8 0%, #dfb9b3 100%)',
                    clipPath: 'polygon(0 0, 50% 54%, 0 100%)',
                  }}
                />
                <div
                  className="pointer-events-none absolute inset-0 rounded-xl"
                  style={{
                    background: 'linear-gradient(225deg, #ebd0c5 0%, #d8aeaa 100%)',
                    clipPath: 'polygon(100% 0, 50% 54%, 100% 100%)',
                  }}
                />
                {/* Bottom fold */}
                <div
                  className="pointer-events-none absolute inset-0 rounded-xl"
                  style={{
                    background: 'linear-gradient(0deg, #d7a6a5 0%, #efd6ce 100%)',
                    clipPath: 'polygon(0 100%, 50% 48%, 100% 100%)',
                  }}
                />

                {/* Top 3D animated flap (GSAP controls rotateX) */}
                <div
                  ref={flapRef}
                  className="preserve-3d pointer-events-none absolute inset-x-0 top-0 h-[58%] origin-top"
                  style={{
                    transform: 'rotateX(0deg)',
                    zIndex: stage === 'opening' ? 1 : 4,
                  }}
                >
                  <div
                    className="backface-hidden absolute inset-0 rounded-t-xl"
                    style={{
                      background: 'linear-gradient(180deg, #f8e6dc 0%, #e4c1ba 100%)',
                      clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                      filter: 'drop-shadow(0 6px 10px rgba(48, 12, 28, 0.24))',
                    }}
                  />
                  <div
                    className="backface-hidden absolute inset-0 rounded-t-xl"
                    style={{
                      background: 'linear-gradient(180deg, #d1909d 0%, #f1d3cb 100%)',
                      clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                      transform: 'rotateX(180deg)',
                    }}
                  />
                </div>

                {/* Glossy red wax heart seal splitting into two halves */}
                <div className="pointer-events-none absolute top-[54%] left-1/2 z-10 h-14 w-14 -translate-x-1/2 -translate-y-1/2">
                  {/* Left half */}
                  <div
                    ref={sealLeftRef}
                    className="absolute inset-0 flex items-center justify-center rounded-full"
                    style={{
                      clipPath: 'polygon(0 0, 52% 0, 48% 50%, 54% 100%, 0 100%)',
                      background:
                        'radial-gradient(circle at 32% 28%, #e4526f 0%, #a81c3a 58%, #6d0e24 100%)',
                      boxShadow: '0 8px 20px rgba(100, 8, 28, 0.65)',
                    }}
                  >
                    <Heart className="h-6 w-6 fill-[#ffd8de] text-[#ffd8de]" />
                  </div>
                  {/* Right half */}
                  <div
                    ref={sealRightRef}
                    className="absolute inset-0 flex items-center justify-center rounded-full"
                    style={{
                      clipPath: 'polygon(52% 0, 100% 0, 100% 100%, 54% 100%, 48% 50%)',
                      background:
                        'radial-gradient(circle at 32% 28%, #e4526f 0%, #a81c3a 58%, #6d0e24 100%)',
                      boxShadow: '0 8px 20px rgba(100, 8, 28, 0.65)',
                    }}
                  >
                    <Heart className="h-6 w-6 fill-[#ffd8de] text-[#ffd8de]" />
                  </div>
                </div>
              </button>
            </div>

            <div className="mt-7 h-6">
              {showHint && stage === 'sealed' && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.8 }}
                  className="text-xs tracking-[0.14em] text-[#f5d8a8]"
                >
                  {CONTENT.scene3.hint}
                </motion.p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* UNFOLDED HANDWRITTEN LETTER STAGE — ZERO touch interference while pen writes! */}
      <AnimatePresence>
        {(stage === 'reading' || stage === 'petals') && (
          <motion.div
            key="letter-card"
            initial={{ opacity: 0, y: 60, scale: 0.88, rotateX: -14 }}
            animate={
              stage === 'petals'
                ? { opacity: 0, scale: 0.9, x: 40, filter: 'blur(8px)' }
                : { opacity: 1, y: 0, scale: 1, rotateX: 0 }
            }
            transition={{ duration: stage === 'petals' ? 0.7 : 0.95, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-20 flex max-h-[72dvh] w-full max-w-[430px] flex-col items-center"
          >
            <div className="letter-paper relative flex max-h-[60dvh] w-full flex-col overflow-hidden rounded-2xl border border-[#f5d8a8]/60 px-6 py-7 sm:px-8 sm:py-8">
              {/* Delicate rose corner ornament */}
              <div className="pointer-events-none flex items-center justify-center pb-3 opacity-60">
                <span className="h-px w-10 bg-[#c98496]" />
                <Heart className="mx-2.5 h-3.5 w-3.5 fill-[#c95c7c] text-[#c95c7c]" />
                <span className="h-px w-10 bg-[#c98496]" />
              </div>

              <div
                ref={scrollBoxRef}
                className="soft-scroll flex-1 pr-3 pb-4"
              >
                <p className="font-handwritten text-[24px] leading-[1.68] text-[#451d32] sm:text-[26px]">
                  <PenLetterWriter
                    text={CONTENT.scene3.letter}
                    speedMs={38}
                    active={stage === 'reading'}
                    paused={isPaused}
                    onProgress={handleTypingProgress}
                    onComplete={() => setTypingDone(true)}
                  />
                </p>
              </div>
            </div>

            {typingDone && stage === 'reading' && (
              <motion.button
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.25 }}
                onClick={handleTransitionOut}
                className="glow-btn mt-5 flex min-h-[48px] items-center gap-2 rounded-full px-6 text-[16px] text-[#fff8f0]"
              >
                <span>{CONTENT.scene3.continueLabel}</span>
                <ArrowRight className="h-4 w-4 text-[#f5d8a8]" />
              </motion.button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
