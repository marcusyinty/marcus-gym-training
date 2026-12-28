import { RefObject, useEffect, useLayoutEffect, useRef } from 'react';

// What had the focus when a layer opened, by the layer's element
const openers = new WeakMap<Node, Element | null>();
const isReachable = (element: Element) => element.isConnected && !element.closest('[inert]');

// Back to `from`. When that lies in a layer that is gone or covered by now, to where that layer came from.
const wayBack = (from: Element | null): Element | null => {
  const seen = new Set<Node>();
  let element = from;
  while (element && !isReachable(element)) {
    let layer: Node | null = element;
    while (layer && !openers.has(layer)) layer = layer.parentNode;
    if (!layer || seen.has(layer)) return null;
    seen.add(layer);
    element = openers.get(layer)!;
  }
  return element;
};

// Focus moves into a layer when it opens and back to where it was once it has closed
export const useFocusTrip = (isOpen: boolean, layer: RefObject<HTMLElement | null>) => {
  const wasOpen = useRef(false);
  const opener = useRef<Element | null>(null);
  // Read while rendering: afterwards what lies behind can't be reached any more and has lost the focus
  if (isOpen && !wasOpen.current) opener.current = document.activeElement;
  wasOpen.current = isOpen;
  useLayoutEffect(() => {
    if (!isOpen || !layer.current) return;
    openers.set(layer.current, opener.current);
    // A field in the layer may have taken it already
    if (!layer.current.contains(document.activeElement)) layer.current.focus({ preventScroll: true });
  }, [isOpen]);
  // Given back afterwards, when the opener can be reached again
  useEffect(() => {
    if (!isOpen) return;
    return () => {
      const target = wayBack(opener.current);
      if (target instanceof HTMLElement) target.focus({ preventScroll: true });
    };
  }, [isOpen]);
};
