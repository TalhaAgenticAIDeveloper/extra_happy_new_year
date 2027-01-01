import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CONTENT } from './content.js';
import { audioEngine } from './engine/audioEngine.js';
import { releaseWakeLock, requestWakeLock } from './engine/devicePerf.js';
import {
  loadCollectedStars,
  loadOpenedNotes,
  loadSavedSceneIndex,
  resetProgress,
  saveCollectedStars,
  saveOpenedNotes,
  saveSceneIndex,
} from './engine/storage.js';
import AmbientBackdrop from './components/AmbientBackdrop.jsx';
import ConstellationNav from './components/ConstellationNav.jsx';
import ScenePickerModal from './components/ScenePickerModal.jsx';
import LoadingScreen from './components/LoadingScreen.jsx';
import CountdownLock from './components/CountdownLock.jsx';

import Scene1Universe from './scenes/Scene1Universe.jsx';
import Scene2UniverseOfLove from './scenes/Scene2UniverseOfLove.jsx';
import Scene3Letter from './scenes/Scene3Letter.jsx';
import Scene4Promises from './scenes/Scene4Promises.jsx';
import SceneOurPhotos from './scenes/SceneOurPhotos.jsx';
import Scene5FutureMoments from './scenes/Scene5FutureMoments.jsx';
import Scene6JarOfNotes from './scenes/Scene6JarOfNotes.jsx';
import Scene7Fireworks from './scenes/Scene7Fireworks.jsx';
import Scene8FinalLetter from './scenes/Scene8FinalLetter.jsx';

const TOTAL_SCENES = CONTENT.scenes.length;

function shouldShowLockScreen() {
  if (!CONTENT.features.lockUntilNewYear) return false;
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('preview') === '1') return false;
  const unlockAt = new Date(CONTENT.features.unlockIsoDate).getTime();
  return Date.now() < unlockAt;
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [loadReady, setLoadReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(12);
  const [isLocked, setIsLocked] = useState(() => shouldShowLockScreen());

  const [sceneIndex, setSceneIndex] = useState(() =>
    CONTENT.features.enableResumeLastScene
      ? loadSavedSceneIndex(TOTAL_SCENES - 1)
      : 0
  );
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [soundChoice, setSoundChoice] = useState(null); // 'on' | 'off' | null
  const [pickerOpen, setPickerOpen] = useState(false);

  const [collectedStars, setCollectedStars] = useState(() => loadCollectedStars());
  const [openedNotes, setOpenedNotes] = useState(() => loadOpenedNotes());
  const [autoProgress, setAutoProgress] = useState(0);
  const [sceneReadyToAdvance, setSceneReadyToAdvance] = useState(false);
  const [portalScene2Mounted, setPortalScene2Mounted] = useState(false);

  const elapsedRef = useRef(0);
  const scene2PortalLayerRef = useRef(null);

  // Preload fonts + optional MP3 before unveiling the first scene
  useEffect(() => {
    let active = true;
    audioEngine.preload();

    const p1 = setTimeout(() => active && setLoadProgress(48), 260);
    const p2 = setTimeout(() => active && setLoadProgress(78), 640);

    const finishLoad = () => {
      if (!active) return;
      setLoadProgress(100);
      // Reveal aesthetic "Yes, take me inside ✨" invitation so her first real tap unlocks all audio & haptics!
      setTimeout(() => active && setLoadReady(true), 350);
    };

    const fontsPromise =
      document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    const minWait = new Promise((res) => setTimeout(res, 1150));

    Promise.all([fontsPromise, minWait]).then(finishLoad).catch(finishLoad);

    return () => {
      active = false;
      clearTimeout(p1);
      clearTimeout(p2);
    };
  }, []);

  // Persist current scene index so refreshing resumes seamlessly
  useEffect(() => {
    saveSceneIndex(sceneIndex);
    setAutoProgress(0);
    setSceneReadyToAdvance(false);
    elapsedRef.current = 0;

    if (sceneIndex !== 0) {
      setPortalScene2Mounted(false);
    }

    // Strictly keep theme.mp3 OFF during Scene 1; start it from Scene 2 onwards!
    if (sceneIndex === 0) {
      audioEngine.setThemeAllowed(false);
      if (!audioEngine.enabled) {
        audioEngine.stopAfterFirstScene();
        audioEngine.setPaused(true);
      }
    } else {
      audioEngine.stopSecondScene(0);
      audioEngine.stopAfterFirstScene();
      audioEngine.setThemeAllowed(true);
      if (soundChoice !== 'off') {
        if (!audioEngine.enabled) {
          audioEngine.enableWithMusic({ restart: sceneIndex === 1 });
          setSoundChoice('on');
          setIsMuted(false);
        } else if (!audioEngine.ended) {
          audioEngine.setPaused(false);
        }
      }
    }

    // Subtle music ducking during intimate letter scenes (Scene 3 Letter & Final Letter)
    const isLetter = sceneIndex === 2 || sceneIndex === 8;
    audioEngine.setDucked(isLetter);
  }, [sceneIndex, soundChoice]);

  // Wake Lock API + pause gracefully when the browser tab/WhatsApp view hides
  useEffect(() => {
    if (CONTENT.features.enableWakeLock && !loading && !isLocked) {
      requestWakeLock();
    }

    const onVisibility = () => {
      const hidden = document.visibilityState === 'hidden';
      // audioEngine enforces themeAllowed & pausedForDoor internally so wrong tracks never leak
      audioEngine.setPaused(hidden || isPaused || audioEngine.ended);
      if (!hidden && CONTENT.features.enableWakeLock) {
        requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      releaseWakeLock();
    };
  }, [loading, isLocked, isPaused, sceneIndex]);

  // Target duration in seconds for the active scene
  const currentDurationSec = useMemo(() => {
    const key = CONTENT.scenes[sceneIndex]?.key;
    return CONTENT.timings[key] || 45;
  }, [sceneIndex]);

  // Master gentle auto-advance timer (never cuts off before a scene marks itself ready)
  useEffect(() => {
    if (
      loading ||
      isLocked ||
      isPaused ||
      !CONTENT.features.enableAutoAdvance ||
      sceneIndex === 0 || // Opening waits for user tap to enter
      sceneIndex === TOTAL_SCENES - 1 // Final scene stays until Replay
    ) {
      return;
    }

    const tickMs = 250;
    const id = setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      elapsedRef.current += tickMs / 1000;
      const ratio = Math.min(1, elapsedRef.current / currentDurationSec);
      setAutoProgress(ratio);

      // Only auto-advance once BOTH target reading time elapsed AND scene content finished
      if (ratio >= 1 && sceneReadyToAdvance) {
        clearInterval(id);
        setSceneIndex((prev) => Math.min(TOTAL_SCENES - 1, prev + 1));
      }
    }, tickMs);

    return () => clearInterval(id);
  }, [loading, isLocked, isPaused, sceneIndex, currentDurationSec, sceneReadyToAdvance]);

  const handleEnterFromLoader = useCallback(() => {
    // Synchronously unlock Web Audio, decode WAV buffers, prime streaming MP3s & enable vibration!
    audioEngine.unlock();
    try {
      navigator.vibrate?.(18);
    } catch {
      // ignore
    }
    setLoading(false);
  }, []);

  const handleMarkReady = useCallback(() => {
    setSceneReadyToAdvance(true);
  }, []);

  const handleChooseMusic = useCallback((turnOn) => {
    if (turnOn) {
      audioEngine.enableWithMusic();
      audioEngine.playSoftChime(587.33);
      setSoundChoice('on');
      setIsMuted(false);
    } else {
      audioEngine.enableQuietly();
      setSoundChoice('off');
      setIsMuted(true);
    }
  }, []);

  const handleStartMusicFromBirth = useCallback(() => {
    // Only unlock streaming audio silently inside a real gesture (never plays theme.mp3 on Scene 1)
    audioEngine.unlock();
  }, []);

  const handleStartSecondSceneMusic = useCallback(() => {
    if (soundChoice === 'off') return;
    audioEngine.playSecondScene({ restart: true });
  }, [soundChoice]);

  const handleStopSecondSceneForDoor = useCallback(() => {
    // Immediately stop second_scene.mp3 (whether finished or not) & keep door screen silent!
    audioEngine.stopSecondScene(0);
    audioEngine.setPausedForDoor(true);
  }, []);

  const handleEnterUniverse = useCallback(() => {
    // Stop Scene 1 audio cleanly and start theme.mp3 from 0:00 as we enter Scene 2!
    audioEngine.stopSecondScene(0);
    audioEngine.stopAfterFirstScene();
    audioEngine.setPausedForDoor(false);
    audioEngine.setThemeAllowed(true);
    if (soundChoice !== 'off') {
      if (!audioEngine.enabled) {
        audioEngine.enableWithMusic({ restart: true });
      } else {
        audioEngine.ended = false;
        audioEngine.setPaused(false);
      }
      setSoundChoice('on');
      setIsMuted(false);
    }
    // Unclip & unpause the ALREADY MOUNTED Scene 2 — zero remount, zero flicker!
    if (scene2PortalLayerRef.current) {
      scene2PortalLayerRef.current.style.clipPath = 'none';
      scene2PortalLayerRef.current.style.WebkitClipPath = 'none';
      scene2PortalLayerRef.current.style.opacity = '1';
    }
    setSceneIndex(1);
  }, [soundChoice]);

  const handleToggleMute = useCallback(() => {
    const nowUnmuted = audioEngine.toggleMute();
    setIsMuted(!nowUnmuted);
    setSoundChoice(nowUnmuted ? 'on' : 'off');
  }, []);

  const handleTogglePause = useCallback(() => {
    setIsPaused((prev) => {
      const next = !prev;
      audioEngine.setPaused(next);
      return next;
    });
  }, []);

  const goToScene = useCallback((idx) => {
    const clamped = Math.max(0, Math.min(TOTAL_SCENES - 1, idx));
    audioEngine.playTap();
    setSceneIndex(clamped);
    setIsPaused(false);
    if (clamped === 0) {
      audioEngine.resetAllForReplay();
      setSoundChoice(null);
      setIsMuted(true);
    } else {
      audioEngine.ended = false;
      audioEngine.setPaused(false);
    }
  }, []);

  const handlePrev = useCallback(() => {
    if (sceneIndex > 0) goToScene(sceneIndex - 1);
  }, [sceneIndex, goToScene]);

  const handleNext = useCallback(() => {
    if (sceneIndex < TOTAL_SCENES - 1) goToScene(sceneIndex + 1);
  }, [sceneIndex, goToScene]);

  const handleCollectStar = useCallback((starId) => {
    audioEngine.playStarFound();
    setCollectedStars((prev) => {
      if (prev.includes(starId)) return prev;
      const next = [...prev, starId];
      saveCollectedStars(next);
      return next;
    });
  }, []);

  const handleOpenNote = useCallback((noteIdx) => {
    setOpenedNotes((prev) => {
      if (prev.includes(noteIdx)) return prev;
      const next = [...prev, noteIdx];
      saveOpenedNotes(next);
      return next;
    });
  }, []);

  const handleReplay = useCallback(() => {
    audioEngine.resetAllForReplay();
    resetProgress(true);
    setOpenedNotes([]);
    setSoundChoice(null);
    setIsMuted(true);
    setIsPaused(false);
    setSceneIndex(0);
  }, []);

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-[#070312] select-none">
      {/* Continuous living ambient sky backdrop morphing across scenes */}
      <AmbientBackdrop sceneIndex={sceneIndex} />

      {/* Preloader + poetic first-tap invitation (unlocks audio & haptics cleanly before Scene 1!) */}
      <AnimatePresence>
        {loading && (
          <LoadingScreen
            progress={loadProgress}
            ready={loadReady}
            onEnter={handleEnterFromLoader}
          />
        )}
      </AnimatePresence>

      {/* Optional New Year 2027 countdown lock screen */}
      {!loading && isLocked && <CountdownLock onUnlock={() => setIsLocked(false)} />}

      {/* Main cinematic experience */}
      {!loading && !isLocked && (
        <>
          <ConstellationNav
            sceneIndex={sceneIndex}
            totalScenes={TOTAL_SCENES}
            isPaused={isPaused}
            isMuted={isMuted}
            collectedStarsCount={collectedStars.length}
            autoProgress={autoProgress}
            onPrev={handlePrev}
            onNext={handleNext}
            onTogglePause={handleTogglePause}
            onToggleMute={handleToggleMute}
            onOpenPicker={() => setPickerOpen(true)}
            onSelectScene={goToScene}
            minimal={sceneIndex === 0}
          />

          <div className="relative z-10 h-full w-full">
            {/* Persistent Scene 2 layer: mounted behind Scene 1's doorway (paused & clipped to arch)
                so opening the doors reveals Scene 2 directly and NEVER remounts it! */}
            {(sceneIndex === 1 || (sceneIndex === 0 && portalScene2Mounted)) && (
              <div
                ref={scene2PortalLayerRef}
                className="fixed inset-0"
                style={{
                  zIndex: sceneIndex === 1 ? 15 : 25,
                  opacity: sceneIndex === 1 ? 1 : 0,
                  pointerEvents: sceneIndex === 1 ? 'auto' : 'none',
                  background:
                    sceneIndex === 0
                      ? 'radial-gradient(circle at 50% 44%, rgba(217, 107, 152, 0.28), transparent 46%), radial-gradient(circle at 18% 22%, rgba(92, 42, 138, 0.42), transparent 52%), linear-gradient(180deg, #070316 0%, #1a0b34 55%, #0e051d 100%)'
                      : 'transparent',
                }}
              >
                <Scene2UniverseOfLove
                  isPaused={isPaused || sceneIndex === 0}
                  onComplete={() => setSceneIndex(2)}
                  onMarkReady={handleMarkReady}
                  collectedStars={collectedStars}
                  onCollectStar={handleCollectStar}
                />
              </div>
            )}

            <AnimatePresence mode="wait">
              {sceneIndex !== 1 && (
              <motion.section
                key={`scene-${sceneIndex}`}
                initial={{ opacity: sceneIndex === 7 ? 1 : sceneIndex === 0 ? 1 : 0 }}
                animate={{ opacity: 1 }}
                exit={{
                  opacity: 0,
                  transition: {
                    duration: sceneIndex === 6 ? 0.08 : sceneIndex === 0 ? 0.01 : 0.85,
                    ease: [0.22, 1, 0.36, 1],
                  },
                }}
                transition={{
                  duration: sceneIndex === 7 ? 0.18 : 0.85,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={sceneIndex === 0 ? 'h-full w-full' : 'relative z-20 h-full w-full'}
              >
                {sceneIndex === 0 && (
                  <Scene1Universe
                    isPaused={isPaused}
                    onStartMusic={handleStartMusicFromBirth}
                    onStartSecondSceneMusic={handleStartSecondSceneMusic}
                    onStopSecondSceneForDoor={handleStopSecondSceneForDoor}
                    onEnter={handleEnterUniverse}
                    onPortalMount={setPortalScene2Mounted}
                    scene2LayerRef={scene2PortalLayerRef}
                    collectedStars={collectedStars}
                    onCollectStar={handleCollectStar}
                  />
                )}

                {sceneIndex === 2 && (
                  <Scene3Letter
                    isPaused={isPaused}
                    onComplete={() => setSceneIndex(3)}
                    onMarkReady={handleMarkReady}
                  />
                )}

                {sceneIndex === 3 && (
                  <Scene4Promises
                    isPaused={isPaused}
                    onComplete={() => setSceneIndex(4)}
                    onMarkReady={handleMarkReady}
                    collectedStars={collectedStars}
                    onCollectStar={handleCollectStar}
                  />
                )}

                {sceneIndex === 4 && (
                  <SceneOurPhotos
                    isPaused={isPaused}
                    onComplete={() => setSceneIndex(5)}
                    onMarkReady={handleMarkReady}
                  />
                )}

                {sceneIndex === 5 && (
                  <Scene5FutureMoments
                    isPaused={isPaused}
                    onComplete={() => setSceneIndex(6)}
                    onMarkReady={handleMarkReady}
                  />
                )}

                {sceneIndex === 6 && (
                  <Scene6JarOfNotes
                    isPaused={isPaused}
                    openedNotes={openedNotes}
                    onOpenNote={handleOpenNote}
                    collectedStars={collectedStars}
                    onComplete={() => setSceneIndex(7)}
                    onMarkReady={handleMarkReady}
                  />
                )}

                {sceneIndex === 7 && (
                  <Scene7Fireworks
                    isPaused={isPaused}
                    onComplete={() => setSceneIndex(8)}
                    onMarkReady={handleMarkReady}
                  />
                )}

                {sceneIndex === 8 && (
                  <Scene8FinalLetter
                    isPaused={isPaused}
                    onReplay={handleReplay}
                    onOpenPicker={() => setPickerOpen(true)}
                  />
                )}
              </motion.section>
              )}
            </AnimatePresence>
          </div>

          <ScenePickerModal
            open={pickerOpen}
            currentIndex={sceneIndex}
            collectedStarsCount={collectedStars.length}
            onClose={() => setPickerOpen(false)}
            onSelect={goToScene}
            onReplay={handleReplay}
          />
        </>
      )}
    </main>
  );
}
