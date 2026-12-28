// Logging or correcting one set, as the store's own actions in the right order. They are dispatched together,
// so the page only ever shows the result. Pure: works out what to do from the newest data.
import type { AppDataV3 } from './model';
import type { StoreAction } from './store/reducer';
import { completedIndexes, setDetails, setTags } from './store/selectors';
import { displayWeight, WeightUnit } from './units';

export interface SetToLog {
  slotId: string;
  setIndex: number;
  weight: string; // as shown in `unit`; '' means body weight
  reps: string;
  unit: WeightUnit;
}

export const logSetActions = (data: AppDataV3, { slotId, setIndex, weight, reps, unit }: SetToLog): StoreAction[] => {
  const stored = setDetails(data, slotId)[setIndex];
  const isDone = completedIndexes(data, slotId).includes(setIndex);
  // A weight typed in the other unit stays exactly as it was typed unless it was really changed here
  const weightChanged = weight !== (stored ? displayWeight(stored.weight, stored.unit, unit) : '');
  const repsChanged = reps !== (stored?.reps ?? '');
  if (isDone && !weightChanged && !repsChanged) return [];

  const edits: StoreAction[] = [];
  if (weightChanged) edits.push({ type: 'editWeight', slotId, setIndex, weight, unit });
  // Always sent: it also saves when the set was done
  edits.push({ type: 'editReps', slotId, setIndex, reps, unit });
  const tick: StoreAction = { type: 'toggleSet', slotId, setIndex, unit };
  if (!isDone) return [...edits, tick];

  // A correction unticks the set first: bests only look at ticked sets, so the new weight never counts together
  // with the old reps. The tag (which goes away with the tick) comes back.
  const tag = setTags(data, slotId)[setIndex];
  return [tick, ...edits, tick, ...(tag ? [{ type: 'setTag' as const, slotId, setIndex, tag }] : [])];
};
