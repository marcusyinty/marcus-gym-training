import { useRef } from 'react';

// The last value that was there: what a closing layer keeps showing while it moves away
export const useLast = <T>(value: T | null | undefined): T | null => {
  const last = useRef<T | null>(null);
  if (value !== null && value !== undefined) last.current = value;
  return last.current;
};
