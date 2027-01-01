/**
 * Lightweight localStorage persistence so refresh can resume the current scene
 * and keep collected golden stars safely saved.
 */

const KEYS = {
  sceneIndex: 'lu2027_scene_index',
  stars: 'lu2027_golden_stars',
  notesOpened: 'lu2027_notes_opened',
  musicChoice: 'lu2027_music_choice',
};

function safeRead(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore private-mode storage restrictions
  }
}

export function loadSavedSceneIndex(maxIndex) {
  const val = safeRead(KEYS.sceneIndex, 0);
  if (typeof val !== 'number' || Number.isNaN(val)) return 0;
  return Math.max(0, Math.min(maxIndex, Math.floor(val)));
}

export function saveSceneIndex(index) {
  safeWrite(KEYS.sceneIndex, index);
}

export function loadCollectedStars() {
  const val = safeRead(KEYS.stars, []);
  return Array.isArray(val) ? val : [];
}

export function saveCollectedStars(stars) {
  safeWrite(KEYS.stars, Array.from(new Set(stars)));
}

export function loadOpenedNotes() {
  const val = safeRead(KEYS.notesOpened, []);
  return Array.isArray(val) ? val : [];
}

export function saveOpenedNotes(notes) {
  safeWrite(KEYS.notesOpened, Array.from(new Set(notes)));
}

export function resetProgress(keepStars = false) {
  safeWrite(KEYS.sceneIndex, 0);
  safeWrite(KEYS.notesOpened, []);
  if (!keepStars) safeWrite(KEYS.stars, []);
}
