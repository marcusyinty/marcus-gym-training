import { useEffect, useRef } from 'react';
import { backStack } from '../lib/backStack';

// While open, the phone's back gesture (and Escape) closes this layer before anything under it
export const useLayer = (isOpen: boolean, close: () => void) => {
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (isOpen) return backStack.open(() => closeRef.current());
  }, [isOpen]);
};
