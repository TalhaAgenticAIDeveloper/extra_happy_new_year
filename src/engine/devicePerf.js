/**
 * Device performance heuristics, DPR cap, reduced motion, and Wake Lock API.
 */

export function getCappedDpr(max = 2) {
  if (typeof window === 'undefined') return 1;
  return Math.min(window.devicePixelRatio || 1, max);
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function getDeviceTier() {
  if (typeof navigator === 'undefined') return 'mid';
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const isMobile = /Mobi|Android|iPhone|iPad|iPod|WhatsApp/i.test(navigator.userAgent || '');
  if (cores <= 4 || mem <= 2) return 'low';
  if (isMobile) return 'mobile';
  return 'desktop';
}

export function getParticleBudget(desktopCount = 900, mobileCount = 650, lowCount = 340) {
  if (prefersReducedMotion()) return Math.min(180, lowCount);
  const tier = getDeviceTier();
  if (tier === 'low') return lowCount;
  if (tier === 'mobile') return mobileCount;
  return desktopCount;
}

let activeWakeLock = null;

export async function requestWakeLock() {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return false;
  try {
    if (document.visibilityState !== 'visible') return false;
    activeWakeLock = await navigator.wakeLock.request('screen');
    activeWakeLock.addEventListener('release', () => {
      activeWakeLock = null;
    });
    return true;
  } catch {
    return false;
  }
}

export async function releaseWakeLock() {
  if (!activeWakeLock) return;
  try {
    await activeWakeLock.release();
  } catch {
    // Ignore errors when releasing
  } finally {
    activeWakeLock = null;
  }
}
