/**
 * iOS & WhatsApp in-app browser safe Audio Engine.
 * - Never auto-plays before a real user tap.
 * - Starts HTML5 Audio + Web AudioContext strictly inside tap handlers.
 * - Soft volume fades + automatic ducking during letter scenes.
 * - Subtle procedural Web Audio SFX (clicks, chimes, wax crack, fireworks, lantern).
 * - Gracefully runs silent for music if /music/theme.mp3 is missing.
 */

import { CONTENT } from '../content.js';

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.musicEl = null;
    this.musicReady = false;
    this.musicFailed = false;
    this.secondSceneEl = null;
    this.secondSceneFailed = false;
    this.secondSceneActive = false;
    this.secondSceneUnlocked = false;
    this.secondSceneFadeRaf = null;
    this.currentSecondSceneVolume = 0;
    this.holdEl = null;
    this.holdFailed = false;
    this.holdPrimerGen = 0;
    this.holdPrimed = false;
    this.holdPendingPlay = null; // waits briefly if 1st-ever decode/resume finishes right after 180ms gate
    this.afterFirstEl = null;
    this.afterFirstFailed = false;
    this.jarBreakEl = null;
    this.jarBreakFailed = false;
    this.starBlastEl = null;
    this.starBlastFailed = false;
    this.fireworkEl = null;
    this.fireworkFailed = false;
    this.fireworkActive = false;
    this.fireworkUnlocked = false;
    this.fireworkFadeRaf = null;
    this.currentFireworkVolume = 0;
    this.writingEl = null;
    this.writingFailed = false;
    this.writingActive = false;
    this.writingUnlocked = false;
    this.writingFadeRaf = null;
    this.currentWritingVolume = 0;
    // Web Audio decoded buffers for zero-latency, AbortError-free WAV/MP3 SFX playback!
    this.buffers = { hold: null, afterFirst: null, jarBreak: null, starBlast: null };
    this.bufferLoading = { hold: false, afterFirst: false, jarBreak: false, starBlast: false };
    this.holdSource = null;
    this.holdStartCtxTime = 0;
    this.holdBufferDuration = 4.389;
    this.afterFirstSource = null;
    this.jarBreakSource = null;
    this.jarBreakStopTimer = null;
    this.starBlastSource = null;
    this.starBlastStopTimer = null;
    this.unlocked = false;
    this.themeAllowed = false; // strictly false during Scene 1 so theme.mp3 NEVER leaks before Scene 2
    this.pausedForDoor = false; // strictly blocks all background music during 3-knock doorway
    this.ended = false; // true after Scene 9 final letter finishes so theme.mp3 stays off until Replay
    this.enabled = false;
    this.muted = false;
    this.explicitlyMuted = false;
    this.holdZoomNodes = null;
    this.targetMusicVolume = CONTENT.media.musicVolume;
    this.currentMusicVolume = 0;
    this.ducked = false;
    this.fadeRaf = null;
    this.preloaded = false;
  }

  _createAudioEl(path, { loop = false, onError } = {}) {
    if (!path || typeof window === 'undefined') return null;
    try {
      const el = new Audio();
      el.src = path;
      el.loop = loop;
      el.preload = 'auto';
      el.setAttribute('playsinline', '');
      if (onError) el.addEventListener('error', onError);
      try {
        el.load();
      } catch {
        // ignore
      }
      return el;
    } catch {
      onError?.();
      return null;
    }
  }

  preload() {
    if (this.preloaded || typeof window === 'undefined') return;
    this.preloaded = true;
    const path = CONTENT.media.musicPath;
    if (!path) {
      this.musicFailed = true;
    } else {
      const el = this._createAudioEl(path, {
        loop: true,
        onError: () => {
          this.musicFailed = true;
        },
      });
      if (el) {
        el.volume = 0;
        el.addEventListener('canplay', () => {
          this.musicReady = true;
        });
        this.musicEl = el;
      }
    }

    // Preload second_scene.mp3 (plays after after_first_scene.wav ends, stops strictly at doorway)
    const secondPath = CONTENT.media.secondSceneMusicPath;
    if (!secondPath) {
      this.secondSceneFailed = true;
    } else {
      const sEl = this._createAudioEl(secondPath, {
        loop: false,
        onError: () => {
          this.secondSceneFailed = true;
        },
      });
      if (sEl) {
        sEl.volume = 0;
        this.secondSceneEl = sEl;
      }
    }

    // Preload HTML5 fallback elements for WAV SFX
    this.holdEl = this._createAudioEl(CONTENT.media.holdSoundPath, {
      loop: false,
      onError: () => {
        this.holdFailed = true;
      },
    });
    this.afterFirstEl = this._createAudioEl(CONTENT.media.afterFirstSceneSoundPath, {
      loop: false,
      onError: () => {
        this.afterFirstFailed = true;
      },
    });
    this.jarBreakEl = this._createAudioEl(CONTENT.media.jarBreaksSoundPath, {
      loop: false,
      onError: () => {
        this.jarBreakFailed = true;
      },
    });
    this.starBlastEl = this._createAudioEl(CONTENT.media.starBlastSoundPath, {
      loop: false,
      onError: () => {
        this.starBlastFailed = true;
      },
    });
    const fwPath = CONTENT.media.fireworkSoundPath;
    if (!fwPath) {
      this.fireworkFailed = true;
    } else {
      const fwEl = this._createAudioEl(fwPath, {
        loop: true,
        onError: () => {
          this.fireworkFailed = true;
        },
      });
      if (fwEl) {
        fwEl.volume = 0;
        this.fireworkEl = fwEl;
      }
    }
    const wrPath = CONTENT.media.writingSoundPath;
    if (!wrPath) {
      this.writingFailed = true;
    } else {
      const wrEl = this._createAudioEl(wrPath, {
        loop: true,
        onError: () => {
          this.writingFailed = true;
        },
      });
      if (wrEl) {
        wrEl.volume = 0;
        this.writingEl = wrEl;
      }
    }

    // Also prefetch raw ArrayBuffers so Web Audio decoding happens immediately on first touch
    this._rawBytes = {};
    this._fetchRawBuffer('hold', CONTENT.media.holdSoundPath);
    this._fetchRawBuffer('afterFirst', CONTENT.media.afterFirstSceneSoundPath);
    this._fetchRawBuffer('jarBreak', CONTENT.media.jarBreaksSoundPath);
    this._fetchRawBuffer('starBlast', CONTENT.media.starBlastSoundPath);
  }

  _fetchRawBuffer(key, path) {
    if (!path || typeof fetch === 'undefined') return;
    fetch(path)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => {
        if (!ab) return;
        this._rawBytes[key] = ab;
        if (this.ctx) this._decodeKey(key);
      })
      .catch(() => {
        // Gracefully fall back to HTML5 <audio> element
      });
  }

  _decodeKey(key) {
    if (!this.ctx || this.buffers[key] || this.bufferLoading[key]) return;
    const raw = this._rawBytes?.[key];
    if (!raw) return;
    this.bufferLoading[key] = true;
    // Slice so raw bytes stay reusable if decode needs retrying
    this.ctx
      .decodeAudioData(raw.slice(0))
      .then((decoded) => {
        this.buffers[key] = decoded;
        if (key === 'hold' && decoded.duration > 0) {
          this.holdBufferDuration = decoded.duration;
          // If the user is actively holding on their very first try waiting for decode, play NOW!
          if (this.holdPendingPlay) {
            const pending = this.holdPendingPlay;
            this.holdPendingPlay = null;
            this._playHoldBufferNow(pending.onEnded);
          }
        }
      })
      .catch(() => {
        // Keep HTML5 fallback alive
      })
      .finally(() => {
        this.bufferLoading[key] = false;
      });
  }

  _primeSilentEl(el, isStillNeeded) {
    if (!el || !el.paused) return;
    try {
      el.muted = true;
      el.volume = 0;
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (!isStillNeeded()) {
            el.pause();
            el.currentTime = 0;
            el.muted = false;
          }
        }).catch(() => {
          if (!isStillNeeded()) {
            el.muted = false;
          }
        });
      } else if (!isStillNeeded()) {
        el.pause();
        el.currentTime = 0;
        el.muted = false;
      }
    } catch {
      // ignore
    }
  }

  /**
   * Unlocks Web Audio + decodes prefetched WAV buffers + silently primes streaming MP3 elements.
   * Never touches active SFX elements so zero AbortErrors or mutes can ever happen!
   */
  unlock() {
    this.preload();
    const ctx = this.ensureContext();
    if (ctx) {
      this._decodeKey('hold');
      this._decodeKey('afterFirst');
      this._decodeKey('jarBreak');
      this._decodeKey('starBlast');
    }

    // Prime second_scene.mp3 once if still in Scene 1 pre-door phase
    if (!this.secondSceneUnlocked && this.secondSceneEl && !this.secondSceneFailed && !this.pausedForDoor && !this.themeAllowed) {
      this.secondSceneUnlocked = true;
      this._primeSilentEl(this.secondSceneEl, () => this.secondSceneActive);
    }

    if (this.unlocked) return;
    this.unlocked = true;

    // Prime streaming theme.mp3 once on gesture for iPhone Safari (never plays during Scene 1!)
    if (this.musicEl && this.musicEl.paused && !this.musicFailed) {
      this._primeSilentEl(this.musicEl, () => this.enabled && this.themeAllowed && !this.pausedForDoor && !this.ended);
    }

    // Prime looping firework.mp3 once on gesture for iPhone Safari (only plays during Scene 8 Celebration!)
    if (!this.fireworkUnlocked && this.fireworkEl && this.fireworkEl.paused && !this.fireworkFailed) {
      this.fireworkUnlocked = true;
      this._primeSilentEl(this.fireworkEl, () => this.fireworkActive);
    }

    // Prime looping writing_sound.mp3 once on gesture for iPhone Safari (plays during Scene 3 & Scene 9 writing!)
    if (!this.writingUnlocked && this.writingEl && this.writingEl.paused && !this.writingFailed) {
      this.writingUnlocked = true;
      this._primeSilentEl(this.writingEl, () => this.writingActive);
    }
  }

  /**
   * Strictly controls whether theme.mp3 is allowed to play at all (false on Scene 1, true on Scene 2+).
   */
  setThemeAllowed(allowed) {
    this.themeAllowed = allowed;
    if (!allowed) {
      if (this.fadeRaf) {
        cancelAnimationFrame(this.fadeRaf);
        this.fadeRaf = null;
      }
      if (this.musicEl) {
        try {
          this.musicEl.pause();
          this.musicEl.currentTime = 0;
          this.musicEl.volume = 0;
        } catch {
          // ignore
        }
      }
      this.currentMusicVolume = 0;
    }
  }

  /**
   * Plays /music/second_scene.mp3 after after_first_scene.wav finishes during Scene 1.
   * Strictly stops if door scene appears, muted, or moving to Scene 2+.
   */
  playSecondScene({ restart = true } = {}) {
    this.preload();
    if (this.secondSceneFailed || !this.secondSceneEl) return;
    if (this.explicitlyMuted || this.muted || this.pausedForDoor || this.themeAllowed) return;
    this.stopAfterFirstScene();
    if (this.secondSceneFadeRaf) {
      cancelAnimationFrame(this.secondSceneFadeRaf);
      this.secondSceneFadeRaf = null;
    }
    this.secondSceneActive = true;
    try {
      this.secondSceneEl.muted = false;
      if (restart) {
        this.secondSceneEl.currentTime = 0;
        this.currentSecondSceneVolume = 0;
        this.secondSceneEl.volume = 0;
      }
      const p = this.secondSceneEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch((err) => {
          if (err && err.name === 'AbortError') return;
        });
      }
      this._fadeSecondScene(CONTENT.media.secondSceneVolume ?? 0.58, 850);
    } catch {
      // ignore
    }
  }

  /**
   * Immediately stops & rewinds /music/second_scene.mp3 (whether finished or not).
   */
  stopSecondScene(durationMs = 0) {
    this.secondSceneActive = false;
    if (this.secondSceneFadeRaf) {
      cancelAnimationFrame(this.secondSceneFadeRaf);
      this.secondSceneFadeRaf = null;
    }
    const el = this.secondSceneEl;
    if (!el) return;
    if (durationMs <= 0) {
      try {
        el.pause();
        el.currentTime = 0;
        el.volume = 0;
        el.muted = false;
      } catch {
        // ignore
      }
      this.currentSecondSceneVolume = 0;
      return;
    }
    this._fadeSecondScene(0, durationMs, () => {
      if (!this.secondSceneActive) {
        try {
          el.pause();
          el.currentTime = 0;
          el.volume = 0;
        } catch {
          // ignore
        }
      }
    });
  }

  _fadeSecondScene(target, durationMs = 600, onDone) {
    const el = this.secondSceneEl;
    if (!el || this.secondSceneFailed) {
      onDone?.();
      return;
    }
    if (this.secondSceneFadeRaf) cancelAnimationFrame(this.secondSceneFadeRaf);
    const startVol = this.currentSecondSceneVolume;
    const startTime = performance.now();

    const step = (now) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const vol = Math.max(0, Math.min(1, startVol + (target - startVol) * eased));
      this.currentSecondSceneVolume = vol;
      try {
        el.volume = vol;
      } catch {
        // ignore
      }
      if (t < 1) {
        this.secondSceneFadeRaf = requestAnimationFrame(step);
      } else {
        this.secondSceneFadeRaf = null;
        onDone?.();
      }
    };
    this.secondSceneFadeRaf = requestAnimationFrame(step);
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Starts /music/theme.mp3 strictly from Scene 2 onwards (never Scene 1!).
   */
  enableWithMusic({ restart = false } = {}) {
    this.preload();
    this.stopSecondScene(0);
    this.themeAllowed = true;
    this.pausedForDoor = false;
    this.enabled = true;
    this.ended = false;
    this.muted = false;
    this.explicitlyMuted = false;
    this.ensureContext();
    if (this.musicEl && !this.musicFailed) {
      this.musicEl.muted = false;
      if (restart) {
        try {
          this.musicEl.currentTime = 0;
        } catch {
          // ignore
        }
      }
    }
    this._startMusicElement();
    this._fadeToTarget();
  }

  /**
   * Gently fades theme.mp3 all the way out and stops it (used at end of final scene).
   */
  stopMusicSmoothly(durationMs = 1800) {
    this.ended = true;
    if (!this.musicEl || this.musicFailed) return;
    this._fadeTo(0, durationMs, () => {
      try {
        this.musicEl?.pause();
      } catch {
        // ignore
      }
    });
  }

  /**
   * Completely stops & rewinds every sound back to initial state for a fresh Replay!
   */
  resetAllForReplay() {
    this.stopHoldZoom(false);
    this.stopAfterFirstScene();
    this.stopSecondScene(0);
    this.stopJarBreakSound();
    this.stopStarBlastSound();
    this.stopFireworkAmbience(0);
    this.stopWritingSound(0);
    if (this.fadeRaf) {
      cancelAnimationFrame(this.fadeRaf);
      this.fadeRaf = null;
    }
    if (this.musicEl) {
      try {
        this.musicEl.pause();
        this.musicEl.currentTime = 0;
        this.musicEl.volume = 0;
        this.musicEl.muted = false;
      } catch {
        // ignore
      }
    }
    this.currentMusicVolume = 0;
    this.enabled = false;
    this.themeAllowed = false;
    this.pausedForDoor = false;
    this.ended = false;
    this.ducked = false;
    this.muted = false;
    this.explicitlyMuted = false;
  }

  enableQuietly() {
    this.preload();
    this.stopSecondScene(0);
    this.enabled = false;
    this.muted = true;
    this.explicitlyMuted = true;
    this.ensureContext();
    if (this.musicEl && !this.musicEl.paused) {
      this._fadeTo(0, 350, () => {
        this.musicEl?.pause();
      });
    }
  }

  toggleMute() {
    this.preload();
    this.ensureContext();
    if (this.muted || this.explicitlyMuted || (!this.enabled && this.themeAllowed)) {
      this.muted = false;
      this.explicitlyMuted = false;
      if (this.themeAllowed && !this.pausedForDoor && !this.ended) {
        this.enabled = true;
        this._startMusicElement();
        this._fadeToTarget();
      } else if (this.secondSceneActive && !this.pausedForDoor) {
        try {
          this.secondSceneEl?.play()?.catch(() => {});
        } catch {
          // ignore
        }
        this._fadeSecondScene(CONTENT.media.secondSceneVolume ?? 0.58, 350);
      }
      if (this.fireworkActive && this.fireworkEl && !this.fireworkFailed) {
        try {
          this.fireworkEl.muted = false;
          this.fireworkEl.play()?.catch(() => {});
        } catch {
          // ignore
        }
        this._fadeFirework(CONTENT.media.fireworkVolume ?? 0.62, 350);
      }
      if (this.writingActive && this.writingEl && !this.writingFailed) {
        try {
          this.writingEl.muted = false;
          this.writingEl.play()?.catch(() => {});
        } catch {
          // ignore
        }
        this._fadeWriting(CONTENT.media.writingVolume ?? 0.52, 300);
      }
      this.playSoftChime();
    } else {
      this.muted = true;
      this.explicitlyMuted = true;
      this.stopHoldZoom(false);
      this._fadeTo(0, 350);
      if (this.fireworkActive && this.fireworkEl) {
        this._fadeFirework(0, 260, () => {
          if (this.explicitlyMuted || this.muted) {
            try {
              this.fireworkEl?.pause();
            } catch {
              // ignore
            }
          }
        });
      }
      if (this.writingActive && this.writingEl) {
        this._fadeWriting(0, 220, () => {
          if (this.explicitlyMuted || this.muted) {
            try {
              this.writingEl?.pause();
            } catch {
              // ignore
            }
          }
        });
      }
      if (this.secondSceneActive && this.secondSceneEl) {
        this._fadeSecondScene(0, 260, () => {
          if (this.explicitlyMuted) {
            try {
              this.secondSceneEl?.pause();
            } catch {
              // ignore
            }
          }
        });
      }
    }
    return !this.muted;
  }

  setDucked(isDucked) {
    this.ducked = isDucked;
    if (this.enabled && !this.muted && this.themeAllowed && !this.pausedForDoor) {
      this._fadeToTarget();
    }
  }

  setPaused(isPaused) {
    // Handle second_scene.mp3 pause/resume during Scene 1 post-blast (never on door!)
    if (this.secondSceneEl && this.secondSceneActive && !this.pausedForDoor && !this.themeAllowed) {
      if (isPaused || this.explicitlyMuted || this.muted) {
        try {
          this.secondSceneEl.pause();
        } catch {
          // ignore
        }
      } else {
        try {
          this.secondSceneEl.play()?.catch(() => {});
        } catch {
          // ignore
        }
      }
    }

    // Handle firework.mp3 pause/resume during Scene 8 New Year Celebration
    if (this.fireworkEl && this.fireworkActive && !this.fireworkFailed) {
      if (isPaused || this.explicitlyMuted || this.muted) {
        try {
          this.fireworkEl.pause();
        } catch {
          // ignore
        }
      } else {
        try {
          this.fireworkEl.muted = false;
          this.fireworkEl.play()?.catch(() => {});
        } catch {
          // ignore
        }
      }
    }

    // Handle writing_sound.mp3 pause/resume during Scene 3 & Scene 9 writing
    if (this.writingEl && this.writingActive && !this.writingFailed) {
      if (isPaused || this.explicitlyMuted || this.muted) {
        try {
          this.writingEl.pause();
        } catch {
          // ignore
        }
      } else {
        try {
          this.writingEl.muted = false;
          this.writingEl.play()?.catch(() => {});
        } catch {
          // ignore
        }
      }
    }

    if (!this.musicEl || this.musicFailed) return;
    if (isPaused || this.ended || this.pausedForDoor || !this.themeAllowed) {
      this._fadeTo(0, 280, () => {
        this.musicEl?.pause();
      });
    } else if (this.enabled && !this.muted) {
      this._startMusicElement();
      this._fadeToTarget();
    }
  }

  setPausedForDoor(flag) {
    this.pausedForDoor = flag;
    if (flag) {
      // Strictly silence ALL background music when doorway appears!
      this.stopSecondScene(0);
      this.stopAfterFirstScene();
      this._fadeTo(0, 220, () => {
        this.musicEl?.pause();
      });
    } else if (this.themeAllowed && this.enabled && !this.muted && !this.ended) {
      this._startMusicElement();
      this._fadeToTarget();
    }
  }

  _startMusicElement() {
    if (!this.musicEl || this.musicFailed || !this.themeAllowed || this.pausedForDoor || this.ended) return;
    try {
      const promise = this.musicEl.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {
          // Will gracefully stay silent if MP3 missing or blocked
        });
      }
    } catch {
      this.musicFailed = true;
    }
  }

  _fadeToTarget() {
    const target = this.muted
      ? 0
      : this.ducked
        ? CONTENT.media.letterMusicVolume
        : CONTENT.media.musicVolume;
    this._fadeTo(target, 750);
  }

  _fadeTo(target, durationMs = 600, onDone) {
    if (!this.musicEl || this.musicFailed) {
      onDone?.();
      return;
    }
    if (this.fadeRaf) cancelAnimationFrame(this.fadeRaf);
    const startVol = this.currentMusicVolume;
    const startTime = performance.now();

    const step = (now) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const vol = Math.max(0, Math.min(1, startVol + (target - startVol) * eased));
      this.currentMusicVolume = vol;
      try {
        this.musicEl.volume = vol;
      } catch {
        // Ignore read-only volume on certain iOS versions
      }
      if (t < 1) {
        this.fadeRaf = requestAnimationFrame(step);
      } else {
        this.fadeRaf = null;
        onDone?.();
      }
    };
    this.fadeRaf = requestAnimationFrame(step);
  }

  _canPlaySfx() {
    if (!CONTENT.features.enableSubtleSfx || this.muted) return false;
    return !!this.ensureContext();
  }

  playTap() {
    if (!this._canPlaySfx()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.08);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playSoftChime(baseFreq = 587.33) {
    if (!this._canPlaySfx()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    [baseFreq, baseFreq * 1.25, baseFreq * 1.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.0001, now + i * 0.06);
      gain.gain.linearRampToValueAtTime(0.032 - i * 0.006, now + i * 0.06 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.7);
    });
  }

  playStarFound() {
    if (!this._canPlaySfx()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.075);
      gain.gain.setValueAtTime(0.0001, now + i * 0.075);
      gain.gain.linearRampToValueAtTime(0.048, now + i * 0.075 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.075 + 0.75);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.8);
    });
  }

  playEnvelopeCrack() {
    if (!this._canPlaySfx()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Soft crisp noise burst for wax seal break
    const bufferSize = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.Q.setValueAtTime(1.8, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    // Warm paper rustle chime
    this.playSoftChime(493.88);
  }

  playPaperUnfold() {
    if (!this._canPlaySfx()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.linearRampToValueAtTime(2600, now + 0.24);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  playFireworkLaunch() {
    if (!this._canPlaySfx()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.35);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.018, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  playFireworkBurst(intensity = 0.7) {
    if (!this._canPlaySfx()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Filtered crackle pop
    const len = Math.floor(ctx.sampleRate * 0.42);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100 + intensity * 1200, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.4);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.055 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    // Subtle deep thump
    const bass = ctx.createOscillator();
    const bGain = ctx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(110, now);
    bass.frequency.exponentialRampToValueAtTime(38, now + 0.25);
    bGain.gain.setValueAtTime(0.045 * intensity, now);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    bass.connect(bGain);
    bGain.connect(ctx.destination);
    bass.start(now);
    bass.stop(now + 0.28);
  }

  playSoftPop() {
    if (!this._canPlaySfx()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Soft airy bubble pop pitch drop
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.085);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    // Delicate sparkling air puff
    const len = Math.floor(ctx.sampleRate * 0.09);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.24));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1600, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.036, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    // Subtle soft sparkle chime right behind the burst
    this.playSoftChime(659.25);
  }

  playGlassCrack() {
    if (!this._canPlaySfx()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Delicate crystalline fracture tick
    const len = Math.floor(ctx.sampleRate * 0.06);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.14));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(3200, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    noise.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    // Subtle glass ping harmonic
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1680 + Math.random() * 620, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.09);
    oGain.gain.setValueAtTime(0.02, now);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playGlassShatter() {
    if (!this._canPlaySfx()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Bright airy burst wash
    const len = Math.floor(ctx.sampleRate * 0.55);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(3600, now);
    hp.Q.setValueAtTime(0.7, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    noise.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    // Cascading magical crystal glass chimes (tinkling shards)
    const freqs = [1567.98, 2093.0, 2637.02, 1975.53, 3135.96, 2349.32, 2793.83];
    freqs.forEach((f, idx) => {
      const start = now + idx * 0.032 + Math.random() * 0.02;
      const osc = ctx.createOscillator();
      const oGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      oGain.gain.setValueAtTime(0.0001, start);
      oGain.gain.linearRampToValueAtTime(0.024, start + 0.008);
      oGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
      osc.connect(oGain);
      oGain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.46);
    });
  }

  playHeartbeat(strength = 1) {
    if (!this._canPlaySfx()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const beats = [
      { offset: 0, startFreq: 86, endFreq: 42, vol: 0.14 * strength, dur: 0.18 },
      { offset: 0.17, startFreq: 68, endFreq: 34, vol: 0.1 * strength, dur: 0.16 },
    ];
    beats.forEach((b) => {
      const t = now + b.offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(b.startFreq, t);
      osc.frequency.exponentialRampToValueAtTime(b.endFreq, t + b.dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(Math.min(0.24, b.vol), t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + b.dur + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + b.dur + 0.08);
    });
  }

  playDoorKnock(knockIndex = 1) {
    if (!CONTENT.features.enableSubtleSfx || this.explicitlyMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm resonant hollow wood thud (slightly higher anticipation per knock 1->2->3)
    const baseFreq = 115 + knockIndex * 18;
    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(baseFreq * 1.45, now);
    thud.frequency.exponentialRampToValueAtTime(baseFreq * 0.48, now + 0.095);
    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.linearRampToValueAtTime(0.32, now + 0.006);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    thud.connect(tGain);
    tGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.14);

    // Crisp knuckle tap attack filtered like wooden panel
    const len = Math.floor(ctx.sampleRate * 0.055);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.18));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(620 + knockIndex * 90, now);
    bp.Q.setValueAtTime(2.6, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.22, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    // Tiny magical fairy shimmer accompanying the floating heart
    this.playSoftChime(523.25 + knockIndex * 65);
  }

  playDoorOpenChime() {
    if (!this._canPlaySfx()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Warm rising dreamy harp chord matching the slow 1.8s double-door opening
    const notes = [392.0, 493.88, 587.33, 739.99, 987.77];
    notes.forEach((f, i) => {
      const start = now + i * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.028 - i * 0.003, start + 0.09);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.6);
    });
  }

  /**
   * Unlocks ONLY second_scene.mp3 silently inside a non-competing user gesture (e.g. touch end or outside tap).
   */
  unlockSecondSceneOnGesture() {
    if (this.secondSceneUnlocked || !this.secondSceneEl || this.secondSceneFailed) return;
    if (this.pausedForDoor || this.themeAllowed) return;
    this.secondSceneUnlocked = true;
    this._primeSilentEl(this.secondSceneEl, () => this.secondSceneActive);
  }

  /**
   * Silently unlocks Web Audio + holdEl directly inside pointerdown/touchstart.
   * Zero competing audio elements and ZERO audible sound on a quick click/tap!
   */
  primeHoldGesture() {
    this.preload();
    const ctx = this.ensureContext();
    if (ctx) {
      this._decodeKey('hold');
      this._decodeKey('afterFirst');
      this._decodeKey('jarBreak');
      this._decodeKey('starBlast');
    }

    // Exclusively start holdEl muted so HTML5 playback is authorized after the 180ms hold-intent delay
    const gen = ++this.holdPrimerGen;
    this.holdPrimed = true;
    if (this.holdEl && !this.holdFailed && (!ctx || ctx.state !== 'running' || !this.buffers.hold)) {
      try {
        this.holdEl.muted = true;
        this.holdEl.volume = 0;
        if (this.holdEl.currentTime > 0.02) {
          this.holdEl.currentTime = 0;
        }
        const p = this.holdEl.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (this.holdPrimerGen !== gen || (!this.holdPrimed && !this.holdPendingPlay)) {
              this.holdEl.pause();
              this.holdEl.currentTime = 0;
            }
          }).catch(() => {
            // ignore AbortError during quick release
          });
        }
      } catch {
        // ignore
      }
    }
  }

  /**
   * Called if user lifts finger BEFORE the hold-intent threshold (quick click/tap).
   * Silences & rewinds the primer with zero sound heard.
   */
  cancelPendingHold() {
    this.holdPrimed = false;
    this.holdPendingPlay = null;
    this.holdPrimerGen++;
    if (this.holdEl) {
      try {
        this.holdEl.onended = null;
        this.holdEl.pause();
        this.holdEl.currentTime = 0;
        this.holdEl.muted = false;
      } catch {
        // ignore
      }
    }
  }

  _playHoldBufferNow(onEnded) {
    if (!this.ctx || !this.buffers.hold || this.explicitlyMuted) return false;
    if (this.holdEl) {
      try {
        this.holdEl.onended = null;
        this.holdEl.pause();
        this.holdEl.currentTime = 0;
        this.holdEl.muted = false;
      } catch {
        // ignore
      }
    }
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.hold;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(1.0, this.ctx.currentTime);
      src.connect(gain);
      gain.connect(this.ctx.destination);
      this.holdSource = src;
      this.holdStartCtxTime = this.ctx.currentTime;
      this.holdBufferDuration = this.buffers.hold.duration || 4.389;
      src.onended = () => {
        if (this.holdSource === src) {
          this.holdSource = null;
          onEnded?.();
        }
      };
      src.start(0);
      return true;
    } catch {
      this.holdSource = null;
      return false;
    }
  }

  /**
   * Starts /music/press_and_hold.wav audibly from 0:00 once hold intent is confirmed.
   * Works reliably even on the VERY FIRST hold via Web Audio buffer (including waiting a few ms
   * if first-ever decode/resume is still finishing) OR the already-unlocked HTML5 <audio> element.
   */
  startHoldZoom(onEnded) {
    if (!CONTENT.features.enableSubtleSfx || this.explicitlyMuted) return;
    this.preload();
    this.holdPrimed = false;
    this.holdPendingPlay = null;
    const startGen = ++this.holdPrimerGen;

    // Stop any previous Web Audio buffer source without pausing the unlocked HTML5 holdEl!
    if (this.holdSource) {
      try {
        this.holdSource.onended = null;
        this.holdSource.stop();
        this.holdSource.disconnect();
      } catch {
        // already stopped
      }
      this.holdSource = null;
    }

    // 1. PREFERRED: If Web Audio context is running and buffer decoded, sample-accurate start from 0:00!
    if (this.ctx && this.ctx.state === 'running' && this.buffers.hold) {
      if (this._playHoldBufferNow(onEnded)) return;
    }

    // 2. If Web Audio context was just created on first hold (still resuming or decoding),
    //    arm holdPendingPlay so press_and_hold.wav starts the instant it's ready!
    if (this.ctx && !this.buffers.hold) {
      this._decodeKey('hold');
      this.holdPendingPlay = { onEnded };
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.holdPendingPlay = { onEnded };
      this.ctx
        .resume()
        .then(() => {
          if (this.holdPendingPlay && this.buffers.hold) {
            const pending = this.holdPendingPlay;
            this.holdPendingPlay = null;
            this._playHoldBufferNow(pending.onEnded);
          }
        })
        .catch(() => {
          // keep HTML5 fallback alive
        });
    }

    // 3. HTML5 <audio> playback of 16-bit PCM press_and_hold.wav (keep unlocked element running seamlessly!)
    if (this.holdEl && !this.holdFailed) {
      try {
        this.holdEl.onended = () => {
          this.holdPendingPlay = null;
          onEnded?.();
        };
        if (this.holdEl.currentTime > 0.02) {
          this.holdEl.currentTime = 0;
        }
        this.holdEl.muted = false;
        this.holdEl.volume = 1.0;
        if (!this.holdEl.paused) {
          // Already playing & unlocked — cancel pending buffer wait so we never double-play!
          this.holdPendingPlay = null;
          return;
        }
        const p = this.holdEl.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (this.holdPrimerGen !== startGen) {
              try {
                this.holdEl.pause();
                this.holdEl.currentTime = 0;
              } catch {
                // ignore
              }
              return;
            }
            // HTML5 started cleanly — cancel pending buffer wait so we never double-play!
            if (!this.holdSource) {
              this.holdPendingPlay = null;
            }
          }).catch((err) => {
            if (err && err.name === 'AbortError') return;
            // If Web Audio decode is already queued via holdPendingPlay, let it play cleanly!
            if (!this.holdPendingPlay) {
              this._startSynthHoldZoom();
            }
          });
        }
        return;
      } catch {
        // fall through to synth swell
      }
    }

    if (!this.holdPendingPlay) {
      this._startSynthHoldZoom();
    }
  }

  getHoldProgress(fallbackPct) {
    if (this.holdSource && this.ctx && this.ctx.state === 'running' && this.holdBufferDuration > 0) {
      const elapsed = Math.max(0, this.ctx.currentTime - this.holdStartCtxTime);
      return Math.min(1, elapsed / this.holdBufferDuration);
    }
    if (
      this.holdEl &&
      !this.holdFailed &&
      !this.holdEl.muted &&
      !this.holdEl.paused &&
      Number.isFinite(this.holdEl.duration) &&
      this.holdEl.duration > 0
    ) {
      return Math.min(1, Math.max(0, this.holdEl.currentTime / this.holdEl.duration));
    }
    return fallbackPct;
  }

  _stopHoldNodesOnly() {
    this.holdPendingPlay = null;
    this.holdPrimerGen++;
    if (this.holdSource) {
      try {
        this.holdSource.onended = null;
        this.holdSource.stop();
        this.holdSource.disconnect();
      } catch {
        // already stopped
      }
      this.holdSource = null;
    }
    if (this.holdEl) {
      try {
        this.holdEl.onended = null;
        this.holdEl.pause();
        this.holdEl.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  _startSynthHoldZoom() {
    const ctx = this.ensureContext();
    if (!ctx || this.holdZoomNodes) return;

    const now = ctx.currentTime;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.035, now + 0.14);
    masterGain.connect(ctx.destination);

    // Layer 1: deep warm rising sub-swell
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(72, now);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.68, now);
    subOsc.connect(subGain);
    subGain.connect(masterGain);

    // Layer 2: silky harmonic shimmer tone
    const toneOsc = ctx.createOscillator();
    toneOsc.type = 'triangle';
    toneOsc.frequency.setValueAtTime(144, now);
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.setValueAtTime(320, now);
    const toneGain = ctx.createGain();
    toneGain.gain.setValueAtTime(0.28, now);
    toneOsc.connect(toneFilter);
    toneFilter.connect(toneGain);
    toneGain.connect(masterGain);

    // Layer 3: airy "zoooooom" rushing noise through sweeping bandpass
    const noiseLen = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(220, now);
    noiseFilter.Q.setValueAtTime(2.1, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.32, now);
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(masterGain);

    subOsc.start(now);
    toneOsc.start(now);
    noise.start(now);

    this.holdZoomNodes = {
      masterGain,
      subOsc,
      toneOsc,
      toneFilter,
      noise,
      noiseFilter,
    };
  }

  updateHoldZoom(pct) {
    const n = this.holdZoomNodes;
    const ctx = this.ctx;
    if (!n || !ctx) return;
    const p = Math.max(0, Math.min(1, pct));
    const eased = p * p;
    const now = ctx.currentTime;

    // Continuously ramp volume, pitch & airy rush frequency higher as she holds!
    n.masterGain.gain.setTargetAtTime(0.028 + p * 0.2, now, 0.06);
    n.subOsc.frequency.setTargetAtTime(72 + eased * 290, now, 0.06);
    n.toneOsc.frequency.setTargetAtTime(144 + eased * 540, now, 0.06);
    n.toneFilter.frequency.setTargetAtTime(320 + eased * 2200, now, 0.06);
    n.noiseFilter.frequency.setTargetAtTime(220 + eased * 2400, now, 0.06);
  }

  stopHoldZoom(burstPayoff = false) {
    if (!burstPayoff) {
      this._stopHoldNodesOnly();
    } else if (this.holdSource) {
      // Let last natural millisecond finish cleanly on peak burst
      this.holdSource.onended = null;
      this.holdSource = null;
    }

    const n = this.holdZoomNodes;
    const ctx = this.ctx;
    this.holdZoomNodes = null;
    if (!n || !ctx) return;

    const now = ctx.currentTime;
    try {
      n.masterGain.gain.cancelScheduledValues(now);
      n.masterGain.gain.setValueAtTime(Math.max(0.0001, n.masterGain.gain.value), now);
      if (burstPayoff) {
        n.subOsc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
        n.noiseFilter.frequency.exponentialRampToValueAtTime(3600, now + 0.08);
        n.masterGain.gain.linearRampToValueAtTime(0.24, now + 0.03);
        n.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      } else {
        n.subOsc.frequency.exponentialRampToValueAtTime(64, now + 0.35);
        n.noiseFilter.frequency.exponentialRampToValueAtTime(180, now + 0.35);
        n.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      }
      const stopAt = now + 0.48;
      n.subOsc.stop(stopAt);
      n.toneOsc.stop(stopAt);
      n.noise.stop(stopAt);
    } catch {
      // Ignore already-stopped nodes
    }
  }

  /**
   * Plays /music/after_first_scene.wav right after the opening hold finishes & blasts.
   * Calls onEnded cleanly when the sound truly finishes so theme.mp3 NEVER overlaps it!
   */
  playAfterFirstScene(onEnded) {
    if (this.explicitlyMuted) {
      onEnded?.();
      return;
    }
    this.preload();
    this.stopAfterFirstScene();
    const ctx = this.ensureContext();
    let fired = false;
    const done = () => {
      if (fired) return;
      fired = true;
      onEnded?.();
    };

    // 1. PREFERRED: zero-latency decoded Web Audio buffer
    if (ctx && this.buffers.afterFirst) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = this.buffers.afterFirst;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.92, ctx.currentTime);
        src.connect(gain);
        gain.connect(ctx.destination);
        this.afterFirstSource = src;
        src.onended = () => {
          if (this.afterFirstSource === src) this.afterFirstSource = null;
          done();
        };
        src.start(0);
        return;
      } catch {
        this.afterFirstSource = null;
      }
    }

    // 2. FALLBACK: HTML5 <audio>
    if (this.afterFirstEl && !this.afterFirstFailed) {
      try {
        this.afterFirstEl.muted = false;
        this.afterFirstEl.onended = done;
        this.afterFirstEl.currentTime = 0;
        this.afterFirstEl.volume = 0.92;
        const p = this.afterFirstEl.play();
        if (p && typeof p.catch === 'function') {
          p.catch((err) => {
            if (err && err.name === 'AbortError') return;
            done();
          });
        }
        return;
      } catch {
        // fall through
      }
    }
    this.playSoftChime(523.25);
    setTimeout(done, 1600);
  }

  stopAfterFirstScene() {
    if (this.afterFirstSource) {
      try {
        this.afterFirstSource.onended = null;
        this.afterFirstSource.stop();
        this.afterFirstSource.disconnect();
      } catch {
        // ignore
      }
      this.afterFirstSource = null;
    }
    if (this.afterFirstEl) {
      try {
        this.afterFirstEl.onended = null;
        this.afterFirstEl.pause();
        this.afterFirstEl.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  /**
   * Plays ONLY the first `maxSeconds` (default 1.0s) of /music/jar_breaks.wav
   * with a tiny smooth fade-out so each jar crack & final shatter sounds crisp (no click/pop).
   */
  playJarBreakSound(maxSeconds = 1.0) {
    if (this.explicitlyMuted) return false;
    this.preload();
    this.stopJarBreakSound();
    const ctx = this.ensureContext();
    const clipSec = Math.max(0.15, maxSeconds);
    const fadeStart = Math.max(0, clipSec - 0.12);

    if (ctx && this.buffers.jarBreak) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = this.buffers.jarBreak;
        const duration = Math.min(clipSec, this.buffers.jarBreak.duration || clipSec);
        const fStart = Math.min(fadeStart, Math.max(0, duration - 0.08));
        const now = ctx.currentTime;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.95, now);
        gain.gain.setValueAtTime(0.95, now + fStart);
        gain.gain.linearRampToValueAtTime(0.0001, now + duration);
        src.connect(gain);
        gain.connect(ctx.destination);
        this.jarBreakSource = src;
        src.onended = () => {
          if (this.jarBreakSource === src) this.jarBreakSource = null;
        };
        src.start(now, 0, duration);
        return true;
      } catch {
        this.jarBreakSource = null;
      }
    }

    if (this.jarBreakEl && !this.jarBreakFailed) {
      try {
        this.jarBreakEl.muted = false;
        this.jarBreakEl.currentTime = 0;
        this.jarBreakEl.volume = 0.92;
        const p = this.jarBreakEl.play();
        if (p && typeof p.catch === 'function') {
          p.catch((err) => {
            if (err && err.name === 'AbortError') return;
            this.jarBreakFailed = true;
          });
        }
        this.jarBreakStopTimer = setTimeout(() => {
          this.stopJarBreakSound();
        }, Math.round(clipSec * 1000));
        return true;
      } catch {
        // ignore
      }
    }
    return false;
  }

  stopJarBreakSound() {
    if (this.jarBreakStopTimer) {
      clearTimeout(this.jarBreakStopTimer);
      this.jarBreakStopTimer = null;
    }
    if (this.jarBreakSource) {
      try {
        this.jarBreakSource.onended = null;
        this.jarBreakSource.stop();
        this.jarBreakSource.disconnect();
      } catch {
        // ignore
      }
      this.jarBreakSource = null;
    }
    if (this.jarBreakEl) {
      try {
        this.jarBreakEl.pause();
        this.jarBreakEl.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  /**
   * Plays an exact slice of /music/star_blast_sound.mp3 (11.024s total):
   * - Rise ("zooooooooo"): offset 0.65s, duration ~3.65s (ends at 4.30s)
   * - Pop  ("THA!"):       offset 5.05s, duration ~1.95s (ends at 7.00s)
   */
  _playStarBlastSlice(offsetSec, durationSec, volume = 0.85, fadeOutSec = 0.18) {
    if (!CONTENT.features.enableSubtleSfx || this.explicitlyMuted || this.muted) return false;
    this.preload();
    this.stopStarBlastSound();
    const ctx = this.ensureContext();
    const dur = Math.max(0.15, durationSec);

    if (ctx && this.buffers.starBlast) {
      try {
        const buf = this.buffers.starBlast;
        const safeOffset = Math.min(Math.max(0, offsetSec), Math.max(0, buf.duration - 0.1));
        const safeDur = Math.min(dur, Math.max(0.1, buf.duration - safeOffset));
        const fStart = Math.max(0, safeDur - fadeOutSec);
        const now = ctx.currentTime;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(volume, now);
        gain.gain.setValueAtTime(volume, now + fStart);
        gain.gain.linearRampToValueAtTime(0.0001, now + safeDur);
        src.connect(gain);
        gain.connect(ctx.destination);
        this.starBlastSource = src;
        src.onended = () => {
          if (this.starBlastSource === src) this.starBlastSource = null;
        };
        src.start(now, safeOffset, safeDur);
        return true;
      } catch {
        this.starBlastSource = null;
      }
    }

    if (this.starBlastEl && !this.starBlastFailed) {
      try {
        this.starBlastEl.muted = false;
        this.starBlastEl.currentTime = offsetSec;
        this.starBlastEl.volume = Math.max(0, Math.min(1, volume));
        const p = this.starBlastEl.play();
        if (p && typeof p.catch === 'function') {
          p.catch((err) => {
            if (err && err.name === 'AbortError') return;
            this.starBlastFailed = true;
          });
        }
        this.starBlastStopTimer = setTimeout(() => {
          this.stopStarBlastSound();
        }, Math.round(dur * 1000));
        return true;
      } catch {
        // ignore
      }
    }
    return false;
  }

  playStarBlastRise(durationSec = 3.65) {
    return this._playStarBlastSlice(0.65, durationSec, 0.78, 0.16);
  }

  playStarBlastPop() {
    return this._playStarBlastSlice(5.05, 1.95, 0.94, 0.25);
  }

  stopStarBlastSound() {
    if (this.starBlastStopTimer) {
      clearTimeout(this.starBlastStopTimer);
      this.starBlastStopTimer = null;
    }
    if (this.starBlastSource) {
      try {
        this.starBlastSource.onended = null;
        this.starBlastSource.stop();
        this.starBlastSource.disconnect();
      } catch {
        // ignore
      }
      this.starBlastSource = null;
    }
    if (this.starBlastEl) {
      try {
        this.starBlastEl.pause();
      } catch {
        // ignore
      }
    }
  }

  /**
   * Plays looping /music/firework.mp3 alongside theme.mp3 during Scene 8 (New Year Celebration).
   */
  playFireworkAmbience() {
    this.preload();
    this.fireworkActive = true;
    if (this.fireworkFailed || !this.fireworkEl) return;
    if (this.explicitlyMuted || this.muted) return;
    if (this.fireworkFadeRaf) {
      cancelAnimationFrame(this.fireworkFadeRaf);
      this.fireworkFadeRaf = null;
    }
    try {
      this.fireworkEl.muted = false;
      this.fireworkEl.currentTime = 0;
      this.currentFireworkVolume = 0;
      this.fireworkEl.volume = 0;
      const p = this.fireworkEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch((err) => {
          if (err && err.name === 'AbortError') return;
        });
      }
      this._fadeFirework(CONTENT.media.fireworkVolume ?? 0.62, 650);
    } catch {
      // ignore
    }
  }

  stopFireworkAmbience(durationMs = 450) {
    this.fireworkActive = false;
    if (this.fireworkFadeRaf) {
      cancelAnimationFrame(this.fireworkFadeRaf);
      this.fireworkFadeRaf = null;
    }
    const el = this.fireworkEl;
    if (!el) return;
    if (durationMs <= 0) {
      try {
        el.pause();
        el.currentTime = 0;
        el.volume = 0;
        el.muted = false;
      } catch {
        // ignore
      }
      this.currentFireworkVolume = 0;
      return;
    }
    this._fadeFirework(0, durationMs, () => {
      if (!this.fireworkActive) {
        try {
          el.pause();
          el.currentTime = 0;
          el.volume = 0;
        } catch {
          // ignore
        }
      }
    });
  }

  _fadeFirework(target, durationMs = 500, onDone) {
    const el = this.fireworkEl;
    if (!el || this.fireworkFailed) {
      onDone?.();
      return;
    }
    if (this.fireworkFadeRaf) cancelAnimationFrame(this.fireworkFadeRaf);
    const startVol = this.currentFireworkVolume;
    const startTime = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const vol = Math.max(0, Math.min(1, startVol + (target - startVol) * eased));
      this.currentFireworkVolume = vol;
      try {
        el.volume = vol;
      } catch {
        // ignore
      }
      if (t < 1) {
        this.fireworkFadeRaf = requestAnimationFrame(step);
      } else {
        this.fireworkFadeRaf = null;
        onDone?.();
      }
    };
    this.fireworkFadeRaf = requestAnimationFrame(step);
  }

  /**
   * Plays looping /music/writing_sound.mp3 alongside theme.mp3 while a letter is being written
   * (Scene 3 & Scene 9). Stops smoothly as soon as writing finishes or the scene unmounts.
   */
  playWritingSound() {
    this.preload();
    this.writingActive = true;
    if (this.writingFailed || !this.writingEl) return;
    if (this.explicitlyMuted || this.muted) return;
    if (this.writingFadeRaf) {
      cancelAnimationFrame(this.writingFadeRaf);
      this.writingFadeRaf = null;
    }
    try {
      this.writingEl.muted = false;
      this.writingEl.currentTime = 0;
      this.currentWritingVolume = 0;
      this.writingEl.volume = 0;
      const p = this.writingEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch((err) => {
          if (err && err.name === 'AbortError') return;
        });
      }
      this._fadeWriting(CONTENT.media.writingVolume ?? 0.52, 420);
    } catch {
      // ignore
    }
  }

  stopWritingSound(durationMs = 380) {
    this.writingActive = false;
    if (this.writingFadeRaf) {
      cancelAnimationFrame(this.writingFadeRaf);
      this.writingFadeRaf = null;
    }
    const el = this.writingEl;
    if (!el) return;
    if (durationMs <= 0) {
      try {
        el.pause();
        el.currentTime = 0;
        el.volume = 0;
        el.muted = false;
      } catch {
        // ignore
      }
      this.currentWritingVolume = 0;
      return;
    }
    this._fadeWriting(0, durationMs, () => {
      if (!this.writingActive) {
        try {
          el.pause();
          el.currentTime = 0;
          el.volume = 0;
        } catch {
          // ignore
        }
      }
    });
  }

  _fadeWriting(target, durationMs = 360, onDone) {
    const el = this.writingEl;
    if (!el || this.writingFailed) {
      onDone?.();
      return;
    }
    if (this.writingFadeRaf) cancelAnimationFrame(this.writingFadeRaf);
    const startVol = this.currentWritingVolume;
    const startTime = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const vol = Math.max(0, Math.min(1, startVol + (target - startVol) * eased));
      this.currentWritingVolume = vol;
      try {
        el.volume = vol;
      } catch {
        // ignore
      }
      if (t < 1) {
        this.writingFadeRaf = requestAnimationFrame(step);
      } else {
        this.writingFadeRaf = null;
        onDone?.();
      }
    };
    this.writingFadeRaf = requestAnimationFrame(step);
  }

  playLanternRelease() {
    if (!this._canPlaySfx()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    [392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      gain.gain.setValueAtTime(0.0001, now + i * 0.11);
      gain.gain.linearRampToValueAtTime(0.032, now + i * 0.11 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 1.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 1.35);
    });
  }
}

export const audioEngine = new AudioEngine();
