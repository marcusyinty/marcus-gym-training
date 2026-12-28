import React, { Fragment, ReactNode, RefObject, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Language, uiTranslations } from '../../data/translations';
import { useFocusTrip } from '../../hooks/useFocusTrip';
import { useLayer } from '../../hooks/useLayer';
import { createPanelStage, PanelStage } from './panelStage';

export interface PanelProps {
  isOpen: boolean;
  isCovered: boolean; // another layer lies over it
  lang: Language;
  onClose: () => void;
}

interface PanelFrameProps extends PanelProps {
  kind: 'sheet' | 'screen'; // a sheet is as high as its content, a screen fills the window
  className?: string;
  title: string;
  subtitle?: ReactNode;
  footer?: ReactNode; // stays in place while the content scrolls
  onMove?: (amount: number) => void;
  children: ReactNode;
}

// The keyboard covers the page without making it smaller: the panel moves up by its height
const useKeyboardRoom = (root: RefObject<HTMLElement | null>, isOpen: boolean) => {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!isOpen || !viewport) return;
    const update = () => {
      // Zoomed in with two fingers the visible part is smaller too, but there is no keyboard
      const room = viewport.scale > 1.01 ? 0 : window.innerHeight - viewport.height - viewport.offsetTop;
      root.current?.style.setProperty('--keyboard', `${Math.max(0, Math.round(room))}px`);
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, [isOpen]);
};

const PanelFrame: React.FC<PanelFrameProps & { onGone: () => void }> = (props) => {
  const { isOpen, isCovered, kind, className = '', title, subtitle, footer, lang, onClose, children } = props;
  const titleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<PanelStage>(null);
  const latest = useRef(props);
  latest.current = props;

  useLayoutEffect(() => {
    const stage = createPanelStage(rootRef.current!, kind === 'screen', {
      onMove: (amount) => latest.current.onMove?.(amount),
      onPull: () => latest.current.onClose(),
      onClosed: () => latest.current.onGone(),
    });
    stageRef.current = stage;
    return () => {
      stage.destroy();
      stageRef.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    if (isOpen) stageRef.current!.open();
    else stageRef.current!.close();
  }, [isOpen]);
  useFocusTrip(isOpen, cardRef);
  useLayer(isOpen, onClose);
  useKeyboardRoom(rootRef, isOpen);

  const closeButton = (
    <button type="button" className="round" onClick={onClose} aria-label={uiTranslations[lang].close}>
      <X />
    </button>
  );
  const isSheet = kind === 'sheet';
  // The head of a sheet stays in place, that of a screen scrolls away with the page: a phone needs the room
  const head = (
    <header className="panel-head">
      <div>
        <h2 id={titleId}>{title}</h2>
        {subtitle}
      </div>
      {isSheet && closeButton}
    </header>
  );
  return (
    <div ref={rootRef} className={`panel is-${kind} ${className}`} inert={!isOpen || isCovered}>
      <div className="panel-scrim" onClick={onClose} />
      <div ref={cardRef} className="panel-card" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        {isSheet ? head : closeButton}
        <div className="panel-body">
          {!isSheet && head}
          {children}
        </div>
        {footer && <footer className="panel-foot">{footer}</footer>}
      </div>
    </div>
  );
};

// Only there while it is open or still on its way out; on its way out it keeps showing what it showed. Opened again
// before it was gone, its content starts over.
export const Panel: React.FC<PanelFrameProps> = (props) => {
  const { isOpen } = props;
  const [isThere, setThere] = useState(false);
  const [opening, setOpening] = useState({ isOpen: false, count: 0 });
  if (isOpen !== opening.isOpen) {
    setOpening({ isOpen, count: opening.count + Number(isOpen) });
    if (isOpen) setThere(true);
  }
  const shown = useRef(props);
  if (isOpen) shown.current = props;
  if (!isThere) return null;
  return (
    <PanelFrame {...shown.current} isOpen={isOpen} onGone={() => setThere(false)}>
      <Fragment key={opening.count}>{shown.current.children}</Fragment>
    </PanelFrame>
  );
};
