import { useCallback, useMemo, useState } from 'react';

export type PanelName = 'menu' | 'reset' | 'details' | 'swap' | 'note' | 'report' | 'newWeek' | 'weeks' | 'pastWeek' | 'body' | 'data' | 'about';

// The open sheets and screens, the newest last. Only the newest can be touched.
export const usePanels = () => {
  const [stack, setStack] = useState<PanelName[]>([]);
  const open = useCallback((name: PanelName) => setStack((old) => [...old.filter((other) => other !== name), name]), []);
  const openInstead = useCallback((name: PanelName) => setStack((old) => [...old.slice(0, -1), name]), []);
  const close = useCallback((name: PanelName) => setStack((old) => old.filter((other) => other !== name)), []);
  const closeAll = useCallback(() => setStack([]), []);
  return useMemo(() => ({ stack, open, openInstead, close, closeAll }), [stack]);
};
