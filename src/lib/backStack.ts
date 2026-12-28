// The phone's back gesture closes the newest open layer (exercise, sheet, screen) instead of leaving the site.
// The browser history gets one entry per open layer; after every change the two are brought in line again, a
// moment later and in one step. So a layer that replaces another one never touches the history at all.

export interface BackStackEnvironment {
  history: { readonly state: unknown; pushState: (state: unknown, unused: string) => void; go: (delta: number) => void };
  onPop: (listener: () => void) => void;
  later: (callback: () => void, ms?: number) => void;
}

export interface BackStack {
  // Registers an open layer; `close` is called when the person goes back. Returns how to remove it again.
  open: (close: () => void) => () => void;
  // Closes the newest layer, for the Escape key; false when nothing is open
  closeTop: () => boolean;
}

export const createBackStack = ({ history, onPop, later }: BackStackEnvironment): BackStack => {
  const layers: (() => void)[] = [];
  let planned = false;
  let travelling = false; // our own history.go() is on its way

  const depth = (): number => {
    const layer = (history.state as { layer?: unknown } | null)?.layer;
    return typeof layer === 'number' ? layer : 0;
  };
  const settle = () => {
    planned = false;
    if (travelling) return;
    const have = depth();
    if (have > layers.length) {
      travelling = true;
      history.go(layers.length - have);
      // A browser that never reports the step must not leave this waiting forever
      later(() => {
        travelling = false;
      }, 1000);
      return;
    }
    const base = (history.state ?? {}) as object;
    for (let layer = have + 1; layer <= layers.length; layer++) history.pushState({ ...base, layer }, '');
  };
  const plan = () => {
    if (planned) return;
    planned = true;
    later(settle);
  };

  onPop(() => {
    if (travelling) travelling = false;
    else while (layers.length > depth()) layers.pop()?.();
    plan();
  });

  return {
    open(close) {
      // Its own function, so the same `close` can be open twice
      const layer = () => close();
      layers.push(layer);
      plan();
      return () => {
        const index = layers.indexOf(layer);
        if (index < 0) return;
        layers.splice(index, 1);
        plan();
      };
    },
    closeTop() {
      const layer = layers.pop();
      layer?.();
      plan();
      return layer !== undefined;
    },
  };
};

export const backStack: BackStack =
  typeof window === 'undefined'
    ? { open: () => () => {}, closeTop: () => false }
    : createBackStack({
        history: window.history,
        onPop: (listener) => window.addEventListener('popstate', listener),
        later: (callback, ms = 0) => window.setTimeout(callback, ms),
      });
