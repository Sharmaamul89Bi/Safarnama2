'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'safarnama:tracker:v1';
const SYNC_EVENT = 'safarnama:tracker-updated';

interface TrackerState {
  visited: string[];
  wishlist: string[];
}

function readState(): TrackerState {
  if (typeof window === 'undefined') return { visited: [], wishlist: [] };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { visited: [], wishlist: [] };
    const parsed = JSON.parse(raw) as Partial<TrackerState>;
    return {
      visited: Array.isArray(parsed.visited) ? parsed.visited.filter((x) => typeof x === 'string') : [],
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist.filter((x) => typeof x === 'string') : [],
    };
  } catch {
    return { visited: [], wishlist: [] };
  }
}

function writeState(next: TrackerState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: next }));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function useTravelTracker() {
  const [state, setState] = useState<TrackerState>({ visited: [], wishlist: [] });
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(readState());
    setHydrated(true);

    const onSync = (e: Event) => {
      const custom = e as CustomEvent<TrackerState>;
      if (custom.detail) {
        setState(custom.detail);
      } else {
        setState(readState());
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setState(readState());
    };

    window.addEventListener(SYNC_EVENT, onSync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SYNC_EVENT, onSync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const toggleVisited = useCallback((slug: string) => {
    const curr = readState();
    const exists = curr.visited.includes(slug);
    const next: TrackerState = {
      visited: exists ? curr.visited.filter((s) => s !== slug) : [...curr.visited, slug],
      // Automatically remove from wishlist when marked visited
      wishlist: exists ? curr.wishlist : curr.wishlist.filter((s) => s !== slug),
    };
    setState(next);
    writeState(next);
  }, []);

  const toggleWishlist = useCallback((slug: string) => {
    const curr = readState();
    const exists = curr.wishlist.includes(slug);
    const next: TrackerState = {
      visited: curr.visited,
      wishlist: exists ? curr.wishlist.filter((s) => s !== slug) : [...curr.wishlist, slug],
    };
    setState(next);
    writeState(next);
  }, []);

  const visitedSet = useMemo(() => new Set(state.visited), [state.visited]);
  const wishlistSet = useMemo(() => new Set(state.wishlist), [state.wishlist]);
  const isVisited = useCallback((slug: string) => visitedSet.has(slug), [visitedSet]);
  const isWishlisted = useCallback((slug: string) => wishlistSet.has(slug), [wishlistSet]);

  return useMemo(
    () => ({
      hydrated,
      visited: state.visited,
      wishlist: state.wishlist,
      visitedSet,
      wishlistSet,
      isVisited,
      isWishlisted,
      toggleVisited,
      toggleWishlist,
    }),
    [
      hydrated,
      state.visited,
      state.wishlist,
      visitedSet,
      wishlistSet,
      isVisited,
      isWishlisted,
      toggleVisited,
      toggleWishlist,
    ],
  );
}
