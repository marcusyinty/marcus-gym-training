import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { ChevronUp, Volume2, VolumeX } from 'lucide-react';
import { Language, uiTranslations } from '../../data/translations';
import { useFocusTrip } from '../../hooks/useFocusTrip';
import { useLast } from '../../hooks/useLast';
import { useLayer } from '../../hooks/useLayer';
import { playRestBeep, vibrateRestOver } from '../../lib/restAlert';
import { addRestTime, formatMmSs, isRestOver, RestCountdown } from '../../lib/restTime';
import type { SetTag } from '../../lib/store/reducer';
import { buzz } from '../../motion/haptics';
import { Feel } from '../exercise/Feel';
import { createRestStage, RestStage } from './restStage';

export interface Rest {
  id: number; // every rest has its own
  countdown: RestCountdown;
  // full: over the whole window; away: a pill at the top; over: the pill says "Next set!"
  place: 'full' | 'away' | 'over';
  slotId: string; // the set just done
  setIndex: number;
  isNewBest: boolean;
}

interface RestLayerProps {
  rest: Rest | null;
  next: string; // what comes after the rest
  tag: SetTag | undefined; // how the set just done felt
  lang: Language;
  soundOn: boolean;
  onTag: (tag: SetTag | null) => void;
  onToggleSound: () => void;
  onChange: (change: Partial<Pick<Rest, 'countdown' | 'place'>>) => void;
  onCovered: (isCovered: boolean) => void;
  onEnd: () => void; // skipped, or over for long enough
}

const CHECK_MS = 250;
// The alert only sounds while the page is on the screen and the rest ended just now (no late beep)
const LATE_ALERT_MS = 2000;
const OVER_VISIBLE_MS = 10_000;
const MORE_SECONDS = 15;
const NEW_BEST_MS = 480; // when the liquid has reached the words

export const RestLayer: React.FC<RestLayerProps> = (props) => {
  const { rest, next, tag, lang, soundOn } = props;
  const t = uiTranslations[lang];
  const shown = useLast(rest);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<RestStage>(null);
  const latest = useRef(props);
  latest.current = props;

  useLayoutEffect(() => {
    const stage = createRestStage(rootRef.current!, {
      onDragTime: (countdown) => latest.current.onChange({ countdown }),
      onCovered: (isCovered) => latest.current.onCovered(isCovered),
    });
    stageRef.current = stage;
    return () => {
      stage.destroy();
      stageRef.current = null;
    };
  }, []);

  const id = rest?.id;
  const place = rest?.place;
  const countdown = rest?.countdown;
  useLayoutEffect(() => {
    const stage = stageRef.current!;
    if (!latest.current.rest) return stage.leave();
    stage.start(latest.current.rest.countdown);
    if (!latest.current.rest.isNewBest) return;
    const timer = window.setTimeout(stage.burst, NEW_BEST_MS);
    return () => window.clearTimeout(timer);
  }, [id]);
  useLayoutEffect(() => {
    if (countdown) stageRef.current!.setCountdown(countdown);
  }, [countdown]);
  useLayoutEffect(() => {
    if (place === 'over') stageRef.current!.finish();
    else if (place) stageRef.current!.setAway(place === 'away');
  }, [id, place]);

  // The end of the rest, recomputed from the clock and as soon as the page is visible again
  useEffect(() => {
    if (!countdown || place === 'over') return;
    let isMissed = false;
    const check = () => {
      const now = Date.now();
      if (stageRef.current?.isHeld() || !isRestOver(countdown, now)) return;
      if (document.visibilityState !== 'visible') {
        isMissed = true;
        return;
      }
      if (!isMissed && now - countdown.endsAt < LATE_ALERT_MS) {
        vibrateRestOver();
        if (latest.current.soundOn) playRestBeep();
      }
      latest.current.onChange({ place: 'over' });
    };
    const interval = window.setInterval(check, CHECK_MS);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', check);
    };
  }, [countdown, place]);
  useEffect(() => {
    if (place !== 'over') return;
    const timer = window.setTimeout(() => latest.current.onEnd(), OVER_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [id, place]);

  const isFull = place === 'full';
  useFocusTrip(isFull, rootRef);
  // Going back puts the timer away instead of leaving the site
  useLayer(isFull, () => props.onChange({ place: 'away' }));
  useEffect(() => {
    if (!place) return;
    document.documentElement.dataset.resting = '';
    return () => {
      delete document.documentElement.dataset.resting;
    };
  }, [place === undefined]);

  // Read out once at the start and once at the end, not every second
  const startText = useRef('');
  const startId = useRef<number>(undefined);
  if (rest && startId.current !== rest.id) {
    startId.current = rest.id;
    startText.current = `${rest.isNewBest ? `${t.newBest}. ` : ''}${t.restStarted(formatMmSs(Math.round(rest.countdown.durationMs / 1000)))}`;
  }

  const words = (
    <>
      <div className="rest-words">
        <p className={shown?.isNewBest ? 'rest-best' : 'rest-title'} key={shown?.id}>
          {shown?.isNewBest ? t.newBest : t.restLabel}
        </p>
        <b className="rest-time" />
        <p>{next}</p>
      </div>
      <div className="rest-small">
        <b className="rest-time" />
        <b className="rest-done">{t.restOverShort}</b>
      </div>
    </>
  );
  return (
    <div ref={rootRef} className="rest" role="group" aria-label={t.restLabel} tabIndex={-1} inert={!rest} data-rest={place ?? 'none'}>
      <p className="sr-only" aria-live="polite">
        {!rest ? '' : place === 'over' ? t.restOver : startText.current}
      </p>
      <div className="rest-dry">{words}</div>
      <div className="rest-wet" aria-hidden="true">
        {words}
      </div>
      <canvas className="rest-chalk" aria-hidden="true" />
      <div className="rest-top" inert={!isFull}>
        <button type="button" onClick={() => props.onChange({ place: 'away' })} aria-label={t.restHide}>
          <ChevronUp />
        </button>
        <button type="button" onClick={props.onToggleSound} aria-label={t.restSound} aria-pressed={soundOn}>
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </div>
      <div className="rest-bottom" inert={!isFull}>
        <div className="rest-feel">
          <p>{t.tagPromptQuestion((shown?.setIndex ?? 0) + 1)}</p>
          <Feel t={t} tag={tag} onTag={props.onTag} />
        </div>
        <button
          type="button"
          onClick={() => {
            if (!rest) return;
            buzz(10);
            props.onChange({ countdown: addRestTime(rest.countdown, Date.now(), MORE_SECONDS) });
          }}
        >
          {t.addRestTime}
        </button>
        <button type="button" onClick={props.onEnd} data-skip>
          {t.skipRest}
        </button>
      </div>
      <button
        type="button"
        className="rest-pill"
        inert={!rest || isFull}
        aria-label={place === 'over' ? t.restOver : t.restShow}
        onClick={() => (place === 'over' ? props.onEnd() : props.onChange({ place: 'full' }))}
      />
    </div>
  );
};
