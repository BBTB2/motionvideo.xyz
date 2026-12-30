import { useSyncExternalStore } from "react";

import { readStorage, writeStorage } from "@/lib/storage";

// Email updates default to on; stored per browser until the real preference
// backend lands.
export const EMAIL_UPDATES_KEY = "motionvideo-email-updates";

const listeners = new Set<() => void>();
const subscribe = (onChange: () => void) => {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
};

const setEmailUpdates = (checked: boolean) => {
  writeStorage(EMAIL_UPDATES_KEY, checked ? "1" : "0");
  for (const onChange of listeners) {
    onChange();
  }
};

export const useEmailUpdates = () => {
  const emailUpdates = useSyncExternalStore(
    subscribe,
    () => readStorage(EMAIL_UPDATES_KEY) !== "0",
    () => true
  );
  return [emailUpdates, setEmailUpdates] as const;
};
