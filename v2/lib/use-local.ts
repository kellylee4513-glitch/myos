'use client';

import { useEffect, useState } from 'react';

export function useLocal<T>(key: string, fallback: T) {
  const [value, setValue] = useState(fallback);
  const [ready, setReady] = useState(false);
  const storageKey = 'myai.v2.' + key;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw !== null) setValue(JSON.parse(raw) as T);
    } catch {
      // Use the initial value if browser storage is unavailable.
    }
    setReady(true);
  }, [storageKey]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      // The UI remains usable for the current visit.
    }
  }, [ready, storageKey, value]);

  return [value, setValue] as const;
}
