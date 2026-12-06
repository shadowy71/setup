'use client';

// Only post IDs are stored, scoped to the signed-in profile on this browser.
// Opening a saved link still goes through the normal server-side post access checks.
import { useCallback, useMemo, useSyncExternalStore } from 'react';
const EVENT = 'campus:saved-posts-change';
const EMPTY = '[]';
const keyFor = (userId) => `campus:saved-posts:v1:${userId}`;
const validId = (value) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function parseSaved(raw) {
  try { const value = JSON.parse(raw); return Array.isArray(value) ? [...new Set(value.filter(validId))] : []; } catch { return []; }
}
function subscribe(listener) {
  window.addEventListener(EVENT, listener); window.addEventListener('storage', listener);
  return () => { window.removeEventListener(EVENT, listener); window.removeEventListener('storage', listener); };
}
const serverSnapshot = () => EMPTY;
export function useSavedPosts(userId) {
  const read = useCallback(() => { try { return userId ? localStorage.getItem(keyFor(userId)) || EMPTY : EMPTY; } catch { return EMPTY; } }, [userId]);
  const raw = useSyncExternalStore(subscribe, read, serverSnapshot);
  const ids = useMemo(() => parseSaved(raw), [raw]);
  const setSaved = useCallback((id, saved) => {
    if (!userId || !validId(id)) return false;
    try {
      const current = parseSaved(localStorage.getItem(keyFor(userId)) || EMPTY);
      const next = saved ? [id, ...current.filter((entry) => entry !== id)] : current.filter((entry) => entry !== id);
      localStorage.setItem(keyFor(userId), JSON.stringify(next));
      window.dispatchEvent(new Event(EVENT));
      return true;
    } catch { return false; }
  }, [userId]);
  return { ids, setSaved };
}
