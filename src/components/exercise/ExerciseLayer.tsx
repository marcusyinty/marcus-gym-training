import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, ArrowUp, ChevronDown, Info, Minus, Pause, PencilLine, Play, Plus, Undo2 } from 'lucide-react';
import { Language, uiTranslations } from '../../data/translations';
import { useFocusTrip } from '../../hooks/useFocusTrip';
import { useLast } from '../../hooks/useLast';
import { useLayer } from '../../hooks/useLayer';
import { buildExerciseView } from '../../lib/exerciseView';
import { logSetActions, SetToLog } from '../../lib/logSet';
import type { AppDataV3 } from '../../lib/model';
import type { SetTag } from '../../lib/store/reducer';
import { suggestSet } from '../../lib/suggest';
import { startTyping, typedValue, typeKey, Typing } from '../../lib/typing';
import { displayWeight, parseNumber, WeightUnit } from '../../lib/units';
import { buzz } from '../../motion/haptics';
import { createRoller, Roller } from '../../motion/roller';
import type { EnrichedExercise } from '../../types/workout';
import { AnatomyMap } from '../AnatomyMap';
import { createDial, Dial, RULER_MAX } from './dial';
import { createExerciseStage, ExerciseStage } from './exerciseStage';
import { Feel } from './Feel';
import { Key, Keypad } from './Keypad';
import { createPlayer, Player } from './player';
import { RulerStrip } from './Ruler';

export interface OpenExercise {
  slot: EnrichedExercise;
  row: HTMLElement; // it grows out of this row and returns to it
}

interface ExerciseLayerProps {
  open: OpenExercise | null;
  firstSlot: EnrichedExercise; // drawn while nothing was opened yet, so the first tap finds the screen ready
  data: AppDataV3;
  dataVersion: number; // goes up when the data was replaced as a whole
  lang: Language;
  unit: WeightUnit;
  isCovered: boolean; // something lies over it
  isResting: boolean; // the rest timer covers it completely: the video can pause
  onMove: (amount: number) => void;
  onLog: (set: SetToLog) => void;
  onUndo: (slotId: string, setIndex: number) => void;
  onTag: (slotId: string, setIndex: number, tag: SetTag | null) => void;
  onToggleUnit: () => void;
  onDetails: () => void;
  onSwap: () => void;
  onNote: () => void;
  onClose: () => void;
}

interface Draft {
  key: string;
  unit: WeightUnit;
  weight: string;
  reps: string;
}

const DOUBLE_TAP_MS = 600;
const UNCOVERED_MS = 800; // no answer from the big button for so long after the rest or the keypad lay over it
const NO_PICTURE = { focus: 0.5, zoom: 1 };

export const ExerciseLayer: React.FC<ExerciseLayerProps> = (props) => {
  const { open, firstSlot, data, dataVersion, lang, unit, isCovered, isResting } = props;
  const t = uiTranslations[lang];
  const isOpen = open !== null;
  const { slot } = useLast(open) ?? { slot: firstSlot };
  const view = useMemo(() => buildExerciseView(data, slot, lang, unit), [data, slot, lang, unit]);
  const { picture } = view;

  // The set on the panel: the one picked by hand, else the next one to do
  const [picked, setPicked] = useState<number | null>(null);
  const [isFull, setFull] = useState(false);
  const [hasVideo, setHasVideo] = useState(false); // it arrived and plays
  const [isPaused, setPaused] = useState(false);
  const [typing, setTyping] = useState<Typing | null>(null);
  const selected = Math.min(picked ?? view.current ?? view.total - 1, view.total - 1);
  const selectedSet = view.sets[selected];

  // The numbers on the panel. They start as suggested and are only saved when the set is logged.
  const place = `${data.currentCycle.id}/${slot.id}/${view.exerciseId}/${selected}/${selectedSet.isDone}/${dataVersion}`;
  const key = `${place}/${isOpen}`;
  const [draft, setDraft] = useState<Draft>({ key: '', unit, weight: '', reps: '' });
  // Numbers set by hand wait here until their set is logged, also while another set or exercise is looked at.
  // A logged set always opens as it was logged.
  const waiting = useRef<Record<string, Draft>>({}).current;
  let now = draft;
  if (draft.key !== key) {
    // Closing keeps the numbers as they are
    if (draft.key !== '' && !isOpen) now = { ...draft, key };
    else now = waiting[place] ? { ...waiting[place], key } : { key, unit, ...pickNumbers(suggestSet(data, slot, selected, unit)) };
  }
  if (now.unit !== unit) now = { ...now, unit, weight: displayWeight(now.weight, now.unit, unit) };
  if (now !== draft) setDraft(now);
  const change = (numbers: Partial<Pick<Draft, 'weight' | 'reps'>>) => {
    const next = { ...now, ...numbers };
    if (!selectedSet.isDone) waiting[place] = next;
    setDraft(next);
  };

  const set: SetToLog = { slotId: slot.id, setIndex: selected, weight: now.weight, reps: now.reps, unit };
  const isUnchanged = selectedSet.isDone && logSetActions(data, set).length === 0;
  const hint = view.hint && !selectedSet.isDone && now.weight !== view.hint.weight ? view.hint : null;
  const info = view.infoFor(selected);

  // ---- motion
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const repsRef = useRef<HTMLSpanElement>(null);
  const stageRef = useRef<ExerciseStage>(null);
  const dialRef = useRef<Dial>(null);
  const rollerRef = useRef<Roller>(null);
  const playerRef = useRef<Player>(null);
  const latest = useRef({ props, t, change });
  latest.current = { props, t, change };

  useLayoutEffect(() => {
    const root = rootRef.current!;
    const video = videoRef.current!;
    const stage = createExerciseStage(root, {
      onMove: (amount) => latest.current.props.onMove(amount),
      onPull: () => latest.current.props.onClose(),
      onTapPicture: () => setFull((full) => !full),
      onClosed: () => {
        video.classList.remove('is-playing');
        video.removeAttribute('src');
        video.load();
      },
    });
    const dial = createDial(root.querySelector('.ex-panel')!, {
      bodyWeight: () => latest.current.t.bodyWeightBig,
      onChange: (weight) => latest.current.change({ weight }),
    });
    stageRef.current = stage;
    dialRef.current = dial;
    rollerRef.current = createRoller(repsRef.current!);
    const player = createPlayer(root.querySelector('.ex-player')!, video);
    playerRef.current = player;
    const showVideo = () => {
      video.classList.add('is-playing');
      setHasVideo(true);
    };
    video.addEventListener('playing', showVideo);
    return () => {
      video.removeEventListener('playing', showVideo);
      stage.destroy();
      dial.destroy();
      player.destroy();
      stageRef.current = null;
      dialRef.current = null;
      playerRef.current = null;
    };
  }, []);

  const arrivingRef = useRef(false);
  useLayoutEffect(() => {
    if (!open) {
      stageRef.current?.close();
      return;
    }
    setPicked(null);
    setFull(false);
    setTyping(null);
    arrivingRef.current = true;
    stageRef.current?.open(open.row, picture ?? NO_PICTURE);
  }, [open]);

  const videoUrl = isOpen && picture ? picture.video : null;
  useEffect(() => {
    const video = videoRef.current!;
    if (!videoUrl) return;
    video.classList.remove('is-playing');
    setHasVideo(false);
    video.src = videoUrl;
    return () => video.pause();
  }, [videoUrl]);
  useEffect(() => {
    const video = videoRef.current!;
    if (!videoUrl) return;
    if (isResting || isPaused) video.pause();
    else video.play().catch(() => {}); // no signal, or the phone saves battery: the picture stays
  }, [videoUrl, isResting, isPaused]);

  useLayoutEffect(() => {
    const how = typing ? 'pin' : arrivingRef.current ? 'arrive' : 'move';
    if (isOpen) dialRef.current?.show(now.weight, unit, how);
  }, [now.key, now.weight, unit, lang, typing === null]);
  useLayoutEffect(() => {
    if (isOpen) rollerRef.current?.show(now.reps, !arrivingRef.current);
    arrivingRef.current = false;
  }, [now.key, now.reps]);
  useLayoutEffect(() => {
    stageRef.current?.setFull(isFull);
    playerRef.current?.show(isFull);
    if (!isFull) setPaused(false);
  }, [isFull]);
  // A longer name or a note changes how much room the picture has
  useLayoutEffect(() => stageRef.current?.layoutChanged(), [view.name, view.note, lang]);

  // ---- layers and keys
  const stopTyping = useCallback(() => setTyping(null), []);
  useFocusTrip(isOpen, rootRef);
  useLayer(isOpen, props.onClose);
  useLayer(isOpen && isFull, () => setFull(false));
  useLayer(isOpen && typing !== null, stopTyping);

  const pressKey = (pressed: Key) => {
    if (!typing) return;
    buzz(4);
    if (pressed === 'done') return setTyping(null);
    const next = typeKey(typing, pressed);
    setTyping(next);
    change({ [next.field]: typedValue(next) });
  };
  const pressKeyRef = useRef(pressKey);
  pressKeyRef.current = pressKey;
  const isTyping = typing !== null;
  useEffect(() => {
    if (!isTyping || isCovered) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const pressed = { Enter: 'done', Backspace: 'delete', Delete: 'delete', ',': '.' }[event.key] ?? event.key;
      if (!/^([0-9.]|done|delete)$/.test(pressed)) return;
      event.preventDefault();
      pressKeyRef.current(pressed as Key);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTyping, isCovered]);

  // ---- actions
  const pressedAt = useRef(-Infinity);
  const uncoveredAt = useRef(-Infinity);
  useLayoutEffect(() => {
    uncoveredAt.current = performance.now();
  }, [isCovered, isTyping]);
  const isLast = view.current === null;
  const press = () => {
    // Two quick taps are one. And a finger on its way to "Skip rest" or "Done" must not log a set when they are
    // gone at that moment.
    const time = performance.now();
    if (time - pressedAt.current < DOUBLE_TAP_MS || time - uncoveredAt.current < UNCOVERED_MS) return;
    pressedAt.current = time;
    if (isUnchanged) {
      if (isLast) props.onClose();
      else setPicked(null);
      return;
    }
    buzz([12, 30, 30]);
    delete waiting[place];
    props.onLog(set);
    setPicked(null);
  };
  const changeReps = (by: number) => {
    const reps = Math.min(999, Math.max(1, Math.round(Number(now.reps) || 0) + by));
    if (String(reps) === now.reps) return;
    buzz(5);
    change({ reps: String(reps) });
  };

  const buttonText = !selectedSet.isDone ? t.logSet(selected + 1) : !isUnchanged ? t.saveSet(selected + 1) : isLast ? t.finishExercise : t.backToSet((view.current ?? 0) + 1);
  const weightText = now.weight === '' ? t.bodyWeightBig : `${now.weight} ${unit}`;
  const repsText = `${now.reps || 0} ${t.repsWord}`;

  return (
    <div ref={rootRef} className="ex" role="dialog" aria-modal="true" aria-label={view.name} tabIndex={-1} inert={!isOpen || isCovered} data-slot={slot.id}>
      <div className="ex-black" />
      <div className={`ex-media ${picture ? '' : 'is-empty'}`}>
        {picture && <img key={`still-${picture.large}`} src={picture.large} alt="" draggable={false} style={{ backgroundImage: `url(${picture.small})` }} />}
        <video ref={videoRef} muted loop playsInline preload="auto" tabIndex={-1} aria-hidden="true" />
        <div className="ex-grey">
          {picture && <img key={`grey-${picture.large}`} src={picture.large} alt="" draggable={false} style={{ backgroundImage: `url(${picture.small})` }} />}
        </div>
      </div>

      <div className="ex-hero">
        <div className="ex-shade" />
        {!picture && (
          <div className="ex-anatomy">
            <AnatomyMap primary={slot.primaryMuscleGroupIds} secondary={slot.secondaryMuscleGroupIds} lang={lang} />
          </div>
        )}
        <div className="ex-buttons">
          <button type="button" onClick={props.onClose} aria-label={t.exerciseClose}>
            <ChevronDown />
          </button>
          {view.canSwap && (
            <button type="button" onClick={props.onSwap} aria-label={t.swapButtonLabel(view.name)} aria-haspopup="dialog" data-swap>
              <ArrowLeftRight />
            </button>
          )}
          <button type="button" onClick={props.onDetails} aria-label={t.detailsButton} aria-haspopup="dialog" data-details>
            <Info />
          </button>
        </div>
        <div className="ex-words" inert={isFull}>
          <h2>{view.name}</h2>
          {view.note && (
            <button type="button" className="ex-note" onClick={props.onNote} aria-haspopup="dialog" aria-label={t.remarkRowLabel(view.name, view.note)}>
              <PencilLine />
              <span>{view.note}</span>
            </button>
          )}
          <div className="ex-sets">
            {view.sets.map(({ index, isDone, result, tag }) => (
              <button
                key={index}
                type="button"
                className={isDone ? 'is-done' : ''}
                aria-pressed={index === selected}
                aria-label={isDone ? `${t.setDoneLabel(index + 1)}, ${result}${tag ? `, ${t.tagNames[tag]}` : ''}` : t.setBtn(index + 1)}
                onClick={() => {
                  setTyping(null);
                  setPicked(index === view.current ? null : index);
                }}
              >
                {isDone && (
                  <small>
                    {t.setTab(index + 1)}
                    {tag && <i>{t.tagNames[tag]}</i>}
                  </small>
                )}
                <b>{isDone ? result : t.setTab(index + 1)}</b>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="ex-panel" inert={isFull} data-typing={typing?.field}>
        <div className="ex-info">
          {typing ? (
            <div className="ex-fields" role="group">
              <button type="button" aria-pressed={typing.field === 'weight'} onClick={() => setTyping(startTyping('weight', now.weight))}>
                {weightText}
              </button>
              <button type="button" aria-pressed={typing.field === 'reps'} onClick={() => setTyping(startTyping('reps', now.reps))}>
                {repsText}
              </button>
            </div>
          ) : selectedSet.isDone ? (
            <>
              <Feel t={t} tag={selectedSet.tag} onTag={(tag) => props.onTag(slot.id, selected, tag)} />
              <button
                type="button"
                className="ex-undo"
                aria-label={t.undoSet(selected + 1)}
                onClick={() => {
                  setPicked(selected);
                  props.onUndo(slot.id, selected);
                }}
              >
                <Undo2 />
                {t.undo}
              </button>
            </>
          ) : hint ? (
            <button type="button" className="ex-hint" onClick={() => change({ weight: hint.weight, reps: String(hint.reps) })}>
              <ArrowUp />
              <span>{t.goUpHint(hint.reached, `${hint.weight} ${unit}`)}</span>
            </button>
          ) : (
            <p>{info || t.repsAim(t.repsText(slot.reps))}</p>
          )}
        </div>

        <div className="bar">
          <div className="bar-rod is-left" />
          <div className="bar-rod is-right" />
          <div className="bar-plates" />
          <button type="button" className="bar-number" aria-label={`${weightText}. ${t.typeWeight}`} onClick={() => setTyping(startTyping('weight', now.weight))} />
          <button type="button" className="bar-unit" aria-label={t.switchUnit(unit === 'kg' ? 'lbs' : 'kg')} onClick={props.onToggleUnit}>
            {unit}
          </button>
          {typing && (
            <div className="bar-typing" aria-live="polite">
              <b className={typing.isFresh ? 'is-fresh' : ''}>{typing.text || ' '}</b>
              <span>{typing.field === 'weight' ? unit : t.repsWord}</span>
            </div>
          )}
        </div>

        <div className="ex-low">
          <div className="ex-controls" inert={isTyping}>
            <div
              className="ruler"
              role="slider"
              tabIndex={0}
              aria-label={t.weightLabel(unit)}
              aria-valuemin={0}
              aria-valuemax={RULER_MAX[unit]}
              aria-valuenow={parseNumber(now.weight) ?? 0}
              aria-valuetext={weightText}
            >
              <div className="ruler-strip">
                <RulerStrip unit={unit} />
              </div>
              <div className="ruler-needle" />
            </div>
            <div className="reps">
              <button type="button" onClick={() => changeReps(-1)} aria-label={t.oneLess}>
                <Minus />
              </button>
              <button type="button" className="reps-number" onClick={() => setTyping(startTyping('reps', now.reps))} aria-label={`${repsText}. ${t.typeReps}`}>
                <span ref={repsRef} className="reps-roll" />
                <span className="reps-words">
                  {t.repsWord}
                  <small>{t.repsAim(t.repsText(slot.reps))}</small>
                </span>
              </button>
              <button type="button" onClick={() => changeReps(1)} aria-label={t.oneMore}>
                <Plus />
              </button>
            </div>
            <button type="button" className="main-button" onClick={press} data-log>
              {buttonText}
            </button>
          </div>
          <Keypad t={t} isOpen={isTyping} hasPoint={typing?.field === 'weight'} onKey={pressKey} />
        </div>
      </div>

      <div className="ex-player" inert={!isFull}>
        <button type="button" hidden={!hasVideo} onClick={() => setPaused(!isPaused)} aria-label={isPaused ? t.videoPlay : t.videoPause}>
          {isPaused ? <Play /> : <Pause />}
        </button>
        <div className="ex-line" hidden={!hasVideo} role="slider" tabIndex={0} aria-label={t.videoPlace} aria-valuemin={0} aria-valuemax={100}>
          <i />
        </div>
      </div>
    </div>
  );
};

const pickNumbers = ({ weight, reps }: { weight: string; reps: string }) => ({ weight, reps });
