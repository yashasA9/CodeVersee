import { useCallback, useState } from 'react';

export function usePersistentSize(key: string, defaultValue: number, min: number, max: number) {
  const [size, setSizeState] = useState(() => {
    const stored = Number(window.localStorage.getItem(key));
    return clamp(Number.isFinite(stored) && stored > 0 ? stored : defaultValue, min, max);
  });

  const setSize = useCallback((next: number) => {
    const bounded = clamp(next, min, max);
    setSizeState(bounded);
    window.localStorage.setItem(key, String(Math.round(bounded)));
  }, [key, min, max]);

  return [clamp(size, min, max), setSize] as const;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, Math.max(min, max)));
}
