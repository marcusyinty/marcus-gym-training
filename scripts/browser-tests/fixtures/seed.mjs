// Made-up training data in the app's saved format (v3): weeks of the 5-day program with believable numbers.
const DAY = 24 * 60 * 60 * 1000;

// Per day: slot, sets, kilos (0: body weight) and reps
export const PLAN = [
  [['incline-db-press', 3, 45, 8], ['lat-pulldown', 3, 55, 10], ['machine-shoulder-press', 3, 40, 9], ['one-arm-dumbbell-row', 3, 27.5, 10], ['rope-cable-tricep-pushdown', 3, 25, 12], ['incline-db-supinated-wrist-curl', 3, 12.5, 10]],
  [['leg-press', 3, 140, 10], ['rdl', 3, 70, 8], ['bulgarian-split-squat', 3, 20, 10], ['seated-leg-curl', 3, 45, 12], ['standing-calf-raises', 3, 60, 15]],
  [['flat-db-press', 3, 50, 8], ['standing-cable-fly', 3, 15, 12], ['btb-lateral-raise', 4, 7.5, 15], ['cable-overhead-tricep-extension', 3, 22.5, 12], ['reverse-crunch-abs-a', 3, 0, 15], ['decline-ab-crunch', 3, 5, 14]],
  [['seated-cable-row', 3, 50, 12], ['straight-arm-cable-pulldown', 3, 20, 14], ['cable-facepull', 3, 17.5, 15], ['db-hammer-curl', 3, 15, 11], ['seated-db-supinated-wrist-curls', 2, 10, 15], ['seated-db-pronated-wrist-curls', 2, 7.5, 13], ['bicycle-crunches', 3, 0, 16], ['reverse-crunch-abs-b', 3, 0, 14]],
  [['rdl-lower-b', 3, 70, 9], ['seated-leg-curl-lower-b', 3, 45, 12], ['leg-press-lower-b', 3, 145, 8], ['seated-leg-extension', 3, 40, 14], ['45-degree-back-extension', 3, 10, 15]],
];
export const SETS = PLAN.map((day) => day.reduce((sum, [, sets]) => sum + sets, 0)); // 18, 15, 19, 22, 15
const SHARED = { 'reverse-crunch-abs-a': 'reverse-crunch', 'reverse-crunch-abs-b': 'reverse-crunch', 'rdl-lower-b': 'rdl', 'seated-leg-curl-lower-b': 'seated-leg-curl', 'leg-press-lower-b': 'leg-press' };
const exerciseOf = (slot) => SHARED[slot] ?? slot;

// done: how many sets of each day are logged, in the program's order. The third set of an exercise is one rep short.
export const week = (id, start, { done = SETS, lift = 0, repsLess = 0, end } = {}) => {
  const slots = {};
  PLAN.forEach((day, dayIndex) => {
    let left = done[dayIndex];
    let minutes = 0;
    for (const [slot, sets, kilos, reps] of day) {
      const logged = {};
      for (let i = 0; i < sets && left > 0; i++, left--) {
        minutes += 3;
        logged[i] = {
          weight: kilos ? String(kilos + lift) : '',
          reps: String(reps - repsLess - (i === 2 ? 1 : 0)),
          unit: 'kg',
          done: true,
          updatedAt: new Date(start + dayIndex * DAY + minutes * 60_000).toISOString(),
          ...(i === 0 && { tag: 'good' }),
          ...(i === 2 && { tag: 'max' }),
        };
      }
      if (Object.keys(logged).length > 0) slots[slot] = { slotId: slot, exerciseId: exerciseOf(slot), performedExerciseId: exerciseOf(slot), sets: logged };
    }
  });
  return { id, startedAt: new Date(start).toISOString(), ...(end && { endedAt: new Date(end).toISOString() }), slots };
};

// Three finished weeks and a fourth one. Its last day with sets was started 40 minutes ago (or the week itself).
export const sample = ({ done = [18, 5, 0, 0, 0], now = Date.now() } = {}) => {
  const start = now - Math.max(0, done.findLastIndex((sets) => sets > 0)) * DAY - 40 * 60_000;
  const before = (weeks) => start - weeks * 7 * DAY;
  return {
    schemaVersion: 3,
    currentCycle: week('w4', start, { done }),
    archivedCycles: [
      week('w1', before(3), { lift: -5, repsLess: 1, end: before(2) }),
      week('w2', before(2), { lift: -2.5, end: before(1) }),
      week('w3', before(1), { repsLess: 1, end: start }),
    ],
    bests: Object.fromEntries(PLAN.flat().filter(([, , kilos]) => kilos).map(([slot, , kilos, reps]) => [exerciseOf(slot), { weight: String(kilos), reps: String(reps), unit: 'kg' }])),
    reportShownCycleIds: ['w1', 'w2', 'w3'],
    remarks: { 'incline-db-press': 'Bench on hole 3\nFeet flat, elbows in' },
    body: { entries: bodyEntries(24, now), height: { value: '175', unit: 'cm' } },
  };
};

// One entry every three days, the last one today
export const bodyEntries = (count, now = Date.now()) => {
  const entries = {};
  for (let i = 0; i < count; i++) {
    const kilos = 74.6 - i * 0.09 + Math.sin(i * 1.7) * 0.4;
    entries[localDay(now - (count - 1 - i) * 3 * DAY)] = {
      weight: { value: kilos.toFixed(1), unit: 'kg' },
      ...(i % 6 === 5 && { waist: { value: (82 - i * 0.1).toFixed(1), unit: 'cm' } }),
    };
  }
  return entries;
};
export const localDay = (time) => {
  const date = new Date(time);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
};
