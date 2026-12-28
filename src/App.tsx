import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { uiTranslations } from './data/translations';
import { getEnrichedWorkoutProgram, workoutProgram } from './data/workoutProgram';
import { ExerciseLayer, OpenExercise } from './components/exercise/ExerciseLayer';
import { FinishedDay, FinishLayer } from './components/finish/FinishLayer';
import { Home } from './components/home/Home';
import type { HomeStage } from './components/home/homeStage';
import type { PanelProps } from './components/panel/Panel';
import { Rest, RestLayer } from './components/rest/RestLayer';
import { AboutScreen } from './components/screens/AboutScreen';
import { BodyScreen } from './components/screens/BodyScreen';
import { DataScreen } from './components/screens/DataScreen';
import { NewWeekSheet } from './components/screens/NewWeekSheet';
import { ReportScreen } from './components/screens/ReportScreen';
import { WeeksScreen } from './components/screens/WeeksScreen';
import { DetailsSheet } from './components/sheets/DetailsSheet';
import { MenuSheet } from './components/sheets/MenuSheet';
import { NoteSheet } from './components/sheets/NoteSheet';
import { ResetSheet } from './components/sheets/ResetSheet';
import { SwapSheet } from './components/sheets/SwapSheet';
import { Toast } from './components/Toast';
import { useAppData } from './hooks/useAppData';
import { useKeepAwake } from './hooks/useKeepAwake';
import { PanelName, usePanels } from './hooks/usePanels';
import { usePersistentState } from './hooks/usePersistentState';
import { logOutcome, nextUpText } from './lib/afterSet';
import { backStack } from './lib/backStack';
import { buildDayViews, startDayIndex } from './lib/dayView';
import { performedExerciseIdIn, performedExerciseName } from './lib/exerciseVariants';
import { logSetActions, SetToLog } from './lib/logSet';
import { modeItem, showMode, spreadMode } from './lib/mode';
import { unlockRestSound } from './lib/restAlert';
import { restSecondsForReps, startRestCountdown } from './lib/restTime';
import { languageItem, restSoundItem, weightUnitItem } from './lib/savedData';
import { daySummary } from './lib/session';
import { cycleProgress, remarkForSlot, setTags, tickedSetCount } from './lib/store/selectors';
import { swapOptions } from './lib/store/swap';
import { currentWeekNumber } from './lib/weeks';

const days = getEnrichedWorkoutProgram(workoutProgram);
const slots = days.flatMap((day) => day.exercises);
const dayIndexOf = (slotId: string) => days.findIndex((day) => day.exercises.some((slot) => slot.id === slotId));

// The last set of an exercise: the screen behind closes once the rest covers it, or, when the whole day is
// done, right away; then the tick lands in the list, and after a moment the lights come on
const CLOSE_BEHIND_REST_MS = 420;
const CLOSE_LAST_MS = 480;
const FINISH_MS = 1550;
const NEXT_DAY_MS = 380;

export const App: React.FC = () => {
  // Settings, each saved under its own key
  const [lang, setLang] = usePersistentState(languageItem);
  const [unit, setUnit] = usePersistentState(weightUnitItem);
  const [sound, setSound] = usePersistentState(restSoundItem);
  const [mode, setMode] = usePersistentState(modeItem);
  const { data, savingDisabled, replacedCount, droppedChangeCount, dispatch, restore, startNewWeek, swapExercise, setRemark, saveBodyEntry, deleteBodyEntry, setHeight } = useAppData();
  const t = uiTranslations[lang];

  // What lies over the days
  const [exercise, setExercise] = useState<OpenExercise | null>(null);
  const [rest, setRest] = useState<Rest | null>(null);
  const [isRestCovering, setRestCovering] = useState(false);
  const [finished, setFinished] = useState<FinishedDay | null>(null);
  const keepAwakeAfterSet = useKeepAwake(exercise !== null || rest !== null);
  const panels = usePanels();
  const [dayShown, setDayShown] = useState(0); // the day the reset sheet is about
  const [pastWeek, setPastWeek] = useState(0); // in data.archivedCycles, the one whose report is open
  // What another open tab did to the data here (see appDataStore): it saved over an unsaved change, it had already
  // started the new week, or its newer data came in with a swap, a note or a body entry
  const [tabNews, setTabNews] = useState<'droppedChange' | 'weekStarted' | 'updated' | null>(null);

  const homeRef = useRef<HomeStage>(null);
  const [startDay] = useState(() => startDayIndex(data, days, new Date()));
  const dayViews = useMemo(() => buildDayViews(data, days, lang, unit), [data, lang, unit]);
  const week = {
    number: currentWeekNumber(data),
    done: dayViews.reduce((sum, day) => sum + day.done, 0),
    total: dayViews.reduce((sum, day) => sum + day.total, 0),
  };

  useLayoutEffect(() => showMode(mode), [mode]);
  useLayoutEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const latest = useRef({ data, unit });
  latest.current = { data, unit };
  const timers = useRef<number[]>([]);
  const later = (ms: number, act: () => void) => timers.current.push(window.setTimeout(act, ms));
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  useEffect(() => {
    if (droppedChangeCount > 0) setTabNews('droppedChange');
  }, [droppedChangeCount]);
  // Hands a result on, and tells it when another tab's newer data came in first
  const noticing = <R extends { updatedFromOtherTab: boolean }>(result: R): R => {
    if (result.updatedFromOtherTab) setTabNews('updated');
    return result;
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) backStack.closeTop();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ---- logging
  const openExercise = useCallback((slotId: string, row: HTMLElement) => setExercise({ slot: slots.find((slot) => slot.id === slotId)!, row }), []);
  const closeExercise = (slotId: string) => setExercise((open) => (open?.slot.id === slotId ? null : open));
  const restId = useRef(0);

  const logSet = (set: SetToLog) => {
    const day = days[dayIndexOf(set.slotId)];
    const outcome = logOutcome(data, day, set, new Date());
    logSetActions(data, set).forEach(dispatch);
    if (!outcome.isTick) return;
    keepAwakeAfterSet();
    if (outcome.completesDay) {
      setRest(null);
      // Unless the set was undone at once
      const isStillDone = () => {
        const { completed, total } = cycleProgress(latest.current.data, days).perDay[day.id];
        return completed === total;
      };
      later(CLOSE_LAST_MS, () => isStillDone() && closeExercise(set.slotId));
      later(FINISH_MS, () => {
        if (!isStillDone()) return;
        const now = latest.current;
        const { completedSets, totalSets } = cycleProgress(now.data, days);
        setExercise(null);
        panels.closeAll();
        const { id } = now.data.currentCycle;
        setFinished({
          number: day.dayNumber,
          summary: daySummary(now.data, day, now.unit),
          unit: now.unit,
          isNewBest: outcome.isNewBest,
          // The report shows by itself once a week
          isReportNext: completedSets === totalSets && !now.data.reportShownCycleIds.includes(id),
        });
      });
      return;
    }
    // Creating the sound inside this tap lets phones play it when the rest is over
    if (sound === 'on') unlockRestSound();
    const { reps } = slots.find((slot) => slot.id === set.slotId)!;
    restId.current += 1;
    setRest({
      id: restId.current,
      countdown: startRestCountdown(restSecondsForReps(reps), Date.now()),
      place: 'full',
      slotId: set.slotId,
      setIndex: set.setIndex,
      isNewBest: outcome.isNewBest,
    });
    if (outcome.completesExercise) later(CLOSE_BEHIND_REST_MS, () => closeExercise(set.slotId));
  };
  const undoSet = (slotId: string, setIndex: number) => {
    dispatch({ type: 'toggleSet', slotId, setIndex, unit });
    if (rest?.slotId === slotId && rest.setIndex === setIndex) setRest(null);
  };

  const closeFinish = () => {
    if (!finished) return;
    setFinished(null);
    if (finished.isReportNext) {
      dispatch({ type: 'markReportShown', cycleId: data.currentCycle.id });
      later(NEXT_DAY_MS, () => panels.open('report'));
      return;
    }
    // On to the next day that still has sets
    const { perDay } = cycleProgress(data, days);
    const isOpen = (index: number) => perDay[days[index].id].completed < perDay[days[index].id].total;
    const indexes = days.map((_, index) => index);
    const at = days.findIndex((day) => day.dayNumber === finished.number);
    const next = indexes.find((index) => index > at && isOpen(index)) ?? indexes.find(isOpen);
    if (next !== undefined) later(NEXT_DAY_MS, () => homeRef.current?.goTo(next));
  };

  // Only for the week on screen; when another tab has already started a new one, that one shows instead
  const confirmNewWeek = () => {
    const result = startNewWeek(data.currentCycle.id);
    if (result.ok || result.reason === 'alreadyStarted') {
      panels.closeAll();
      setExercise(null);
      setRest(null);
      homeRef.current?.goTo(0);
      if (!result.ok) setTabNews('weekStarted');
    }
    return result;
  };

  const isRestFull = rest?.place === 'full';
  const isCoveredByAll = isRestFull || finished !== null;
  const panel = (name: PanelName): PanelProps => ({
    isOpen: panels.stack.includes(name),
    isCovered: isCoveredByAll || panels.stack[panels.stack.length - 1] !== name,
    lang,
    onClose: () => panels.close(name),
  });
  const screen = (name: PanelName) => ({ ...panel(name), onMove: (amount: number) => homeRef.current?.setBehind(amount) });
  const toggleMode = (next: typeof mode, from: HTMLElement) => next !== mode && spreadMode(() => setMode(next), from);

  // The exercise the sheets are about
  const sheetSlot = exercise?.slot ?? slots[0];
  const performedId = performedExerciseIdIn(data.currentCycle, sheetSlot.id);

  return (
    <div className="app">
      <Home
        ref={homeRef}
        days={dayViews}
        startDay={startDay}
        week={week}
        lang={lang}
        mode={mode}
        isCovered={isCoveredByAll || exercise !== null || panels.stack.length > 0}
        notice={
          savingDisabled && (
            <p className="notice is-problem" data-saving-off>
              <TriangleAlert />
              {t.storageErrorBanner}
            </p>
          )
        }
        onOpenExercise={openExercise}
        onOpenReport={() => panels.open('report')}
        onOpenMenu={() => {
          setDayShown(homeRef.current?.day ?? 0);
          panels.open('menu');
        }}
        onToggleMode={(button) => toggleMode(mode === 'dark' ? 'light' : 'dark', button)}
      />
      <ExerciseLayer
        open={exercise}
        firstSlot={slots[0]}
        data={data}
        dataVersion={replacedCount}
        lang={lang}
        unit={unit}
        isCovered={isCoveredByAll || panels.stack.length > 0}
        isResting={isRestCovering}
        onMove={(amount) => homeRef.current?.setBehind(amount)}
        onLog={logSet}
        onUndo={undoSet}
        onTag={(slotId, setIndex, tag) => dispatch({ type: 'setTag', slotId, setIndex, tag })}
        onToggleUnit={() => setUnit(unit === 'kg' ? 'lbs' : 'kg')}
        onDetails={() => panels.open('details')}
        onSwap={() => panels.open('swap')}
        onNote={() => panels.open('note')}
        onClose={() => setExercise(null)}
      />

      <MenuSheet
        {...panel('menu')}
        week={week}
        pastWeeks={data.archivedCycles.length}
        unit={unit}
        sound={sound}
        mode={mode}
        onGo={panels.openInstead}
        onLanguage={setLang}
        onUnit={setUnit}
        onSound={(next) => {
          if (next === 'on') unlockRestSound();
          setSound(next);
        }}
        onMode={toggleMode}
      />
      <ResetSheet
        {...panel('reset')}
        dayNumber={days[dayShown].dayNumber}
        onResetDay={() => {
          dispatch({ type: 'resetDay', slotIds: days[dayShown].exercises.map((slot) => slot.id) });
          if (rest && dayIndexOf(rest.slotId) === dayShown) setRest(null);
          panels.closeAll();
        }}
        onResetAll={() => {
          dispatch({ type: 'resetAll' });
          setRest(null);
          panels.closeAll();
        }}
      />
      <DetailsSheet {...panel('details')} slot={sheetSlot} data={data} unit={unit} onNote={() => panels.open('note')} />
      <SwapSheet
        {...panel('swap')}
        slot={sheetSlot}
        options={swapOptions(data, sheetSlot.id)}
        onSwap={(to) => {
          const result = noticing(swapExercise({ cycleId: data.currentCycle.id, slotId: sheetSlot.id, from: performedId, to }));
          if (!result.ok && (result.reason === 'weekChanged' || result.reason === 'changedElsewhere')) setTabNews('updated');
          return result;
        }}
      />
      <NoteSheet
        {...panel('note')}
        exerciseName={performedExerciseName(sheetSlot, performedId, lang)}
        text={remarkForSlot(data, sheetSlot.id)}
        onSave={(text) => noticing(setRemark(performedId, text))}
      />

      <ReportScreen {...screen('report')} cycle={data.currentCycle} weekNumber={week.number} days={days} unit={unit} isPast={false} savingDisabled={savingDisabled} onNewWeek={() => panels.open('newWeek')} />
      <NewWeekSheet {...panel('newWeek')} weekNumber={week.number} tickedSets={tickedSetCount(data.currentCycle)} onConfirm={confirmNewWeek} />
      <WeeksScreen
        {...screen('weeks')}
        data={data}
        days={days}
        unit={unit}
        savingDisabled={savingDisabled}
        onOpenWeek={(index) => {
          setPastWeek(index);
          panels.open('pastWeek');
        }}
      />
      {/* Gone when the history changed meanwhile, for example by a restore in another tab */}
      {data.archivedCycles[pastWeek] && (
        <ReportScreen {...panel('pastWeek')} cycle={data.archivedCycles[pastWeek]} weekNumber={pastWeek + 1} days={days} unit={unit} isPast savingDisabled={savingDisabled} />
      )}
      <BodyScreen
        {...screen('body')}
        body={data.body}
        unit={unit}
        onSaveEntry={(request) => noticing(saveBodyEntry(request))}
        onDeleteEntry={(day) => noticing(deleteBodyEntry(day))}
        onSetHeight={(text) => noticing(setHeight(text, unit))}
      />
      <DataScreen {...screen('data')} data={data} savingDisabled={savingDisabled} onRestore={restore} />
      <AboutScreen {...screen('about')} />

      <RestLayer
        rest={rest}
        next={rest ? nextUpText(data, days[dayIndexOf(rest.slotId)], rest.slotId, lang, unit) : ''}
        tag={rest ? setTags(data, rest.slotId)[rest.setIndex] : undefined}
        lang={lang}
        soundOn={sound === 'on'}
        onTag={(tag) => rest && dispatch({ type: 'setTag', slotId: rest.slotId, setIndex: rest.setIndex, tag })}
        onToggleSound={() => {
          if (sound === 'off') unlockRestSound();
          setSound(sound === 'on' ? 'off' : 'on');
        }}
        onChange={(change) => setRest((old) => old && { ...old, ...change })}
        onCovered={setRestCovering}
        onEnd={() => setRest(null)}
      />
      <FinishLayer finished={finished} lang={lang} onClose={closeFinish} />
      <Toast
        text={tabNews === 'droppedChange' ? t.updatedFromOtherTab : tabNews === 'weekStarted' ? t.weekStartedElsewhere : tabNews === 'updated' ? t.updatedFromOtherTabNeutral : null}
        closeLabel={t.dismissNotice}
        onClose={() => setTabNews(null)}
      />
    </div>
  );
};

export default App;
