// Browsers can block localStorage outright (then even reading it throws) or
// refuse writes when it is full. Values that could not be stored are kept
// here, so a choice still applies until the page is closed.
const unstored = new Map<string, string | null>();

/** The stored value; `null` when unset, on the server, or when storage is blocked. */
export const readStorage = (key: string): string | null => {
  const kept = unstored.get(key);
  if (kept !== undefined) {
    return kept;
  }
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

/** Stores `value` (`null` removes it); false when it is only kept in memory. */
export const writeStorage = (key: string, value: string | null): boolean => {
  try {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
    unstored.delete(key);
    return true;
  } catch {
    unstored.set(key, value);
    return false;
  }
};
