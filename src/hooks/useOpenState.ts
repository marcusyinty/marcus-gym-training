import { useState } from 'react';

// State of a sheet or screen that starts over each time it opens
export const useOpenState = <T>(isOpen: boolean, start: T) => {
  const [state, setState] = useState(start);
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setState(start);
  }
  return [state, setState] as const;
};
