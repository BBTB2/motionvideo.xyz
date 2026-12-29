import { useSyncExternalStore } from "react";

import { bookmarkKey } from "@/lib/bookmark-items";
import type { BookmarkKind } from "@/lib/bookmark-items";
import { getBookmarks, setBookmark } from "@/server/bookmark-functions";

interface BookmarkState {
  /** Whose bookmarks these are; `null` while signed out. */
  userId: string | null;
  /** Saved items as `bookmarkKey`s. */
  keys: ReadonlySet<string>;
  /** The server list has arrived for `userId`. */
  loaded: boolean;
}

const SIGNED_OUT: BookmarkState = {
  userId: null,
  keys: new Set(),
  loaded: false,
};

// One shared store for every bookmark button on the page: what the server has
// confirmed, with the clicks it has not answered yet laid over it.
let state = SIGNED_OUT;
const listeners = new Set<() => void>();
let confirmed: ReadonlySet<string> = new Set();

interface Click {
  saved: boolean;
}

// The newest unanswered click for each item.
const pending = new Map<string, Click>();
// Writes for one item are sent in order, so the last click wins.
const queues = new Map<string, Promise<unknown>>();
// Writes confirmed while the list loads, which it may be too old to include.
const confirmedWhileLoading = new Map<string, boolean>();
// Replaced whenever the user changes, so late answers for the previous one
// are recognized and dropped.
let visit = {};

const withBookmark = (
  keys: ReadonlySet<string>,
  key: string,
  saved: boolean
) => {
  const next = new Set(keys);
  if (saved) {
    next.add(key);
  } else {
    next.delete(key);
  }
  return next;
};

const publish = () => {
  let keys = confirmed;
  for (const [key, { saved }] of pending) {
    keys = withBookmark(keys, key, saved);
  }
  state = { ...state, keys };
  for (const listener of listeners) {
    listener();
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useBookmarks = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => SIGNED_OUT
  );

/** Points the store at the current session's user, loading their list. */
export const syncBookmarks = async (userId: string | null) => {
  if (state.userId === userId) {
    return;
  }
  const current = {};
  visit = current;
  confirmed = new Set();
  pending.clear();
  queues.clear();
  confirmedWhileLoading.clear();
  state = { ...SIGNED_OUT, userId };
  publish();
  if (!userId) {
    return;
  }
  try {
    const list = await getBookmarks();
    if (visit !== current) {
      return;
    }
    confirmed = new Set(list?.map(({ kind, id }) => bookmarkKey(kind, id)));
    for (const [key, saved] of confirmedWhileLoading) {
      confirmed = withBookmark(confirmed, key, saved);
    }
    confirmedWhileLoading.clear();
    state = { ...state, loaded: true };
    publish();
  } catch {
    // Buttons stay usable (showing only this visit's saves); the list loads
    // again on the next sign-in.
  }
};

/**
 * Flips one bookmark for the signed-in user. If the save fails, the item goes
 * back to what the server last confirmed, unless a newer click replaced it.
 */
export const toggleBookmark = async (kind: BookmarkKind, id: string) => {
  if (!state.userId) {
    return;
  }
  const current = visit;
  const key = bookmarkKey(kind, id);
  const click: Click = { saved: !state.keys.has(key) };
  pending.set(key, click);
  publish();

  const previous = queues.get(key);
  const write = (async () => {
    try {
      await previous;
    } catch {
      // That click settles itself; this one still goes out.
    }
    // The server saves for whoever is signed in now, so a click made before
    // the user changed must not be sent.
    if (visit !== current) {
      return;
    }
    await setBookmark({ data: { kind, id, saved: click.saved } });
  })();
  queues.set(key, write);
  let succeeded = true;
  try {
    await write;
  } catch {
    succeeded = false;
  }
  if (visit !== current) {
    return;
  }
  if (succeeded) {
    confirmed = withBookmark(confirmed, key, click.saved);
    if (!state.loaded) {
      confirmedWhileLoading.set(key, click.saved);
    }
  }
  if (pending.get(key) === click) {
    pending.delete(key);
  }
  if (queues.get(key) === write) {
    queues.delete(key);
  }
  publish();
};
