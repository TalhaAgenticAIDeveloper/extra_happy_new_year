import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { CONTENT } from '../content.js';

function getRemaining(targetMs) {
  const diff = Math.max(0, targetMs - Date.now());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { diff, days, hours, minutes, seconds };
}

export default function CountdownLock({ onUnlock }) {
  const targetMs = useMemo(
    () => new Date(CONTENT.features.unlockIsoDate).getTime(),
    []
  );
  const [left, setLeft] = useState(() => getRemaining(targetMs));

  const stars = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => ({
        id: i,
        left: `${(i * 41 + 13) % 98 + 1}%`,
        top: `${(i * 29 + 7) % 96 + 2}%`,
        size: (i % 3) + 1.2,
        dur: `${2.8 + (i % 5) * 0.8}s`,
        delay: `${(i % 7) * 0.4}s`,
      })),
    []
  );

  useEffect(() => {
    const id = setInterval(() => {
      const next = getRemaining(targetMs);
      setLeft(next);
      if (next.diff <= 0) {
        clearInterval(id);
        onUnlock?.();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [targetMs, onUnlock]);

  const blocks = [
    { label: 'Days', value: left.days },
    { label: 'Hours', value: left.hours },
    { label: 'Minutes', value: left.minutes },
    { label: 'Seconds', value: left.seconds },
  ];

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-[#070312] px-5 text-center">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 75% 18%, rgba(245, 216, 168, 0.16), transparent 36%), radial-gradient(circle at 28% 72%, rgba(217, 107, 152, 0.22), transparent 44%), linear-gradient(180deg, #070312 0%, #160a2b 58%, #0b0419 100%)',
        }}
      />

      {stars.map((s) => (
        <span
          key={s.id}
          className="animate-twinkle pointer-events-none absolute rounded-full bg-[#fff3dd]"
          style={{
            left: s.left,
            top: s.top,
            width: s.size,
            height: s.size,
            '--dur': s.dur,
            '--delay': s.delay,
          }}
        />
      ))}

      {/* Soft crescent moon */}
      <div
        className="animate-float-slow pointer-events-none absolute top-[10%] right-[12%] h-16 w-16 rounded-full"
        style={{
          background: 'radial-gradient(circle at 35% 35%, #fff8e8 0%, #f5d8a8 58%, rgba(245,216,168,0.12) 100%)',
          boxShadow: '0 0 42px rgba(245, 216, 168, 0.45), 0 0 90px rgba(247, 168, 196, 0.18)',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
        className="relative z-10 flex w-full max-w-md flex-col items-center"
      >
        <div className="glass-pill mb-5 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs tracking-[0.18em] text-[#f5d8a8] uppercase">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{CONTENT.lockScreen.eyebrow}</span>
        </div>

        <h1 className="font-handwritten text-gradient-rose text-4xl leading-tight sm:text-5xl">
          {CONTENT.lockScreen.heading}
        </h1>
        <p className="mt-3 max-w-sm text-lg text-[#f7dde7]/85">
          {CONTENT.lockScreen.subtitle}
        </p>

        <div className="mt-8 grid w-full grid-cols-4 gap-2.5 sm:gap-3">
          {blocks.map((b) => (
            <div
              key={b.label}
              className="glass-panel flex flex-col items-center justify-center rounded-2xl px-2 py-4"
            >
              <span className="text-glow-gold text-2xl font-medium tracking-wider text-[#fff5e4] tabular-nums sm:text-3xl">
                {String(b.value).padStart(2, '0')}
              </span>
              <span className="mt-1 text-[11px] tracking-[0.16em] text-[#f5d8a8]/80 uppercase">
                {b.label}
              </span>
            </div>
          ))}
        </div>

        <p className="mt-7 text-sm tracking-[0.14em] text-[#f7c8d9]/70">
          {CONTENT.lockScreen.footer} · {CONTENT.features.timezoneLabel}
        </p>
      </motion.div>
    </div>
  );
}
