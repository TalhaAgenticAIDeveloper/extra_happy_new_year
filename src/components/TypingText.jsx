import React, { useEffect, useState, useRef } from 'react';
import { prefersReducedMotion } from '../engine/devicePerf.js';

/**
 * Smooth typewriter text component with:
 * - Pause/resume awareness
 * - Tap-to-complete instant reveal
 * - Full respect for prefers-reduced-motion
 */
export default function TypingText({
  text,
  speedMs = 34,
  active = true,
  paused = false,
  completeSignal = 0,
  onComplete,
  onProgress,
  className = '',
  showCursor = true,
}) {
  const reduced = prefersReducedMotion();
  const [count, setCount] = useState(() => (reduced ? text.length : 0));
  const doneRef = useRef(false);
  const lastSignalRef = useRef(completeSignal);
  const onCompleteRef = useRef(onComplete);
  const onProgressRef = useRef(onProgress);

  onCompleteRef.current = onComplete;
  onProgressRef.current = onProgress;

  useEffect(() => {
    setCount(reduced ? text.length : 0);
    doneRef.current = reduced;
    if (reduced && active) {
      onCompleteRef.current?.();
    }
  }, [text, reduced, active]);

  useEffect(() => {
    if (completeSignal !== lastSignalRef.current) {
      lastSignalRef.current = completeSignal;
      setCount(text.length);
      if (!doneRef.current) {
        doneRef.current = true;
        onCompleteRef.current?.();
      }
    }
  }, [completeSignal, text.length]);

  useEffect(() => {
    if (!active || paused || doneRef.current || reduced) return;
    if (count >= text.length) {
      doneRef.current = true;
      onCompleteRef.current?.();
      return;
    }

    const ch = text[count];
    // Natural handwritten cadence pauses on punctuation & paragraph breaks
    let delay = speedMs;
    if (ch === '\n') delay = speedMs * 4.5;
    else if (ch === '.' || ch === '!' || ch === '?') delay = speedMs * 5.2;
    else if (ch === ',') delay = speedMs * 2.6;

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
  }, [active, paused, count, text, speedMs, reduced]);

  const displayed = text.slice(0, count);
  const isTyping = active && count < text.length;

  return (
    <span className={`whitespace-pre-wrap ${className}`}>
      {displayed}
      {showCursor && isTyping && (
        <span
          aria-hidden="true"
          className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.14em] animate-pulse rounded-full bg-[#c96f8f]/85"
        />
      )}
    </span>
  );
}
