export type Language = 'en' | 'zh';

export interface UiTranslations {
  beginnerStandardText: string;
  resetDay: string;
  resetModalTitle: string;
  resetModalText: string;
  resetCurrentDayBtn: (dayNum: number) => string;
  resetAllDaysBtn: string;
  cancel: string;
  dayPill: (dayNum: number) => string;
  sets: string;
  reps: string;
  setBtn: (setNum: number) => string;
  setDoneLabel: (setNum: number) => string;
  restLabel: string;
  restStarted: (time: string) => string;
  restOver: string;
  addRestTime: string;
  skipRest: string;
  restSound: string;
  soundOn: string;
  storageErrorBanner: string;
  dataSectionTitle: string;
  dataSectionText: string;
  backupButton: string;
  restoreButton: string;
  backupUnavailable: string;
  backupSaved: (fileName: string) => string;
  backupFailed: string;
  restoreConfirmTitle: string;
  restoreFromFile: string;
  restoreOnPhone: string;
  restoreOnPhoneUnreadable: string;
  restoreBackupDate: (date: string) => string;
  restoreUnknownDate: string;
  restoreCounts: (weeks: number, sets: number) => string;
  restoreDropped: string;
  restoreWarning: string;
  restoreConfirmButton: string;
  restoreDone: string;
  restoreErrors: {
    tooLarge: string;
    notJson: string;
    wrongApp: string;
    wrongVersion: string;
    missingData: string;
    invalidData: string;
    readFailed: string;
    safetyCopyFailed: string;
    saveFailed: string;
    noStorage: string;
  };
  footerTitle: string;
  footerSub: string;
  aboutTitle: string;
  aboutContent: string;
  close: string;
  targetAnatomy: string;
  frontView: string;
  backView: string;
  primaryTarget: string;
  secondaryTarget: string;
  tapMuscleNotice: string;

  weeklyReportBtn: string;
  saveImage: string;
  imageWorking: string;
  imageSaved: string;
  imageFailed: string;
  reportDays: string;
  reportExercises: string;
  weeklyQuote: string;
  verifiedBadge: string;
  weekLabel: (n: number) => string;
  weekSince: (date: string) => string;
  weekDatesUnknown: string;
  reportSetsTicked: (n: number) => string;
  reportEmpty: string;
  startNewWeekButton: string;
  startNewWeekTitle: string;
  startNewWeekText: string;
  startNewWeekSummary: (week: number, sets: number) => string;
  startNewWeekEmpty: string;
  startNewWeekSavingOff: string;
  startNewWeekFailed: string;
  updatedFromOtherTab: string;
  weekStartedElsewhere: string;
  dismissNotice: string;
  historyTitle: string;
  historyEmpty: string;
  historyEmptyHint: string;
  historyUnreadable: string;
  historyRowSets: (n: number) => string;
  reportBrand: string;
  bodyweightShort: string;
  devLogTitle: string;
  swappedButton: string;
  swapButtonLabel: (exercise: string) => string;
  swapTitle: string;
  swapCurrent: string;
  swapProgramExercise: string;
  swapAlternative: string;
  swapBlockedTicked: string;
  swapConfirmClear: string;
  swapConfirmButton: string;
  swapNotAllowed: string;
  swapSame: string;
  swapSavingOff: string;
  changeSaveFailed: string;
  updatedFromOtherTabNeutral: string;
  remarkPlaceholder: string;
  remarkTitle: (exercise: string) => string;
  remarkHint: string;
  remarkSave: string;
  remarkRowLabel: (exercise: string, remark: string) => string;
  restoreRemarksKept: string;
  restoreRemarksReplaced: string;
  restoreBodyKept: string;
  restoreBodyReplaced: string;
  tagNames: { easy: string; good: string; max: string };
  tagHelp: { easy: string; good: string; max: string };
  tagShort: { easy: string; good: string; max: string };
  tagPromptQuestion: (setNum: number) => string;
  setResultTicked: string;
  lastTimeLine: (date: string | null, result: string) => string;
  reportMaxOnSets: (setNumbers: number[]) => string;
  bodyTitle: string;
  bodyPrivate: string;
  bodyAddEntry: string;
  bodyEditEntry: string;
  bodyDate: string;
  bodyWeight: string;
  bodyWaist: string;
  bodyHips: string;
  bodyOptional: string;
  bodySave: string;
  bodyReplaceQuestion: (day: string) => string;
  bodyReplaceHas: (values: string) => string;
  bodyReplace: string;
  bodyDeleteQuestion: (day: string) => string;
  bodyDelete: string;
  bodyEntries: (n: number) => string;
  bodyShowMore: (n: number) => string;
  bodyHeight: string;
  bodyHeightNotSet: string;
  bodyEdit: string;
  bodyRemove: string;
  bodyWaistShort: (value: string) => string;
  bodyHipsShort: (value: string) => string;
  bodyProblem: {
    badDay: string;
    future: string;
    required: string;
    notNumber: string;
    outOfRange: (field: 'weight' | 'waist' | 'hips' | 'height', low: string, high: string, unit: string) => string;
  };
  bodyAtCap: string;
  bodyChartTitle: string;
  bodyChartEmpty: string;
  bodyChartOne: string;
  bodyChartFew: string;
  bodyRangeLabel: string;
  bodyRanges: Record<'30' | '90' | 'all', string>;
  bodyRangeAria: Record<'30' | '90' | 'all', string>;
  bodyLegendEntries: string;
  bodyLegendAverage: string;
  bodyAverageLater: string;
  bodyRead: (day: string, average: string | null) => string; // average: of the last 7 entries, null before there are 7
  bodySinceFirst: (day: string, change: string) => string;
  bodyLast30: (change: string, from: string, to: string) => string;
  bodyLast30NotEnough: string;
  bodyChartAria: (range: string, n: number, from: string, to: string, low: string, high: string) => string;
  // ---- 2.0 screens ----
  // Days
  weekProgress: (done: number, total: number) => string;
  weekButtonLabel: (week: number, done: number, total: number) => string;
  menuButton: string;
  toLight: string;
  toDark: string;
  plateDay: (n: number) => string;
  plateSets: (n: number) => string;
  repsText: (reps: string) => string; // "8–10/leg" → "8–10 a leg"
  rowPlan: (sets: string, reps: string, extra?: string) => string; // reps: from repsText
  rowLast: (weight: string) => string;
  rowGoUp: (weight: string) => string;
  rowPart: (done: number, total: number) => string;
  rowDone: string;
  rowDoneTop: (result: string) => string;
  dayButtonLabel: (n: number, title: string, done: number, total: number) => string;
  // Exercise
  exerciseClose: string;
  videoPause: string;
  videoPlay: string;
  videoPlace: string;
  bestLine: (result: string) => string;
  detailsButton: string;
  logSet: (n: number) => string;
  saveSet: (n: number) => string;
  backToSet: (n: number) => string;
  finishExercise: string;
  undoSet: (n: number) => string;
  undo: string;
  bodyWeightBig: string;
  repsWord: string;
  repsAim: (reps: string) => string; // reps: from repsText
  oneLess: string;
  oneMore: string;
  weightLabel: (unit: string) => string;
  switchUnit: (unit: string) => string;
  goUpHint: (reached: number, weight: string) => string;
  setTab: (n: number) => string;
  typeWeight: string;
  typeReps: string;
  keyDelete: string;
  keyDone: string;
  keyPoint: string;
  // Rest
  restNextSet: (n: number, total: number, result: string) => string;
  restNextExercise: (name: string) => string;
  restHide: string;
  restShow: string;
  restOverShort: string;
  newBest: string;
  // Finish
  finishTitle: (n: number) => string;
  finishSets: string;
  finishVolume: string;
  finishTime: string;
  finishMinutes: (n: number) => string;
  finishLine: string;
  finishBack: string;
  finishReport: string;
  // Menu
  menuTitle: string;
  menuLanguage: string;
  menuUnit: string;
  menuSound: string;
  menuLook: string;
  lookDark: string;
  lookLight: string;
  menuReset: string;
  menuAbout: string;
  switchOn: string;
  switchOff: string;
  // Details of an exercise
  detailsLast: (date: string | null) => string;
  detailsBest: string;
  detailsNote: string;
  detailsNoteAdd: string;
  detailsNoteEdit: string;
  detailsCue: string;
  detailsNoCue: string;
  detailsMuscles: string;
  strengthTitle: string;
  strengthRepsTitle: string;
  strengthEmpty: string;
  strengthOne: string;
  strengthRead: (week: number, estimate: string | null) => string; // the week shown, and its estimated one-rep max
  strengthHelp: string;
  strengthAria: (from: string, to: string, weeks: number) => string;
}

export const uiTranslations: Record<Language, UiTranslations> = {
  en: {
    beginnerStandardText:
      'Follow prescribed workout day-by-day. Complete all sets & reps with strict tempo as demonstrated in the videos.',
    resetDay: 'Reset Day',
    resetModalTitle: 'Clear which sets?',
    resetModalText: 'Only sets of this week are cleared. Your past weeks and your bests stay.',
    resetCurrentDayBtn: (dayNum) => `Clear day ${dayNum}`,
    resetAllDaysBtn: 'Clear all 5 days',
    cancel: 'Cancel',
    dayPill: (dayNum) => `Day ${dayNum}`,
    sets: 'SETS',
    reps: 'REPS',
    setBtn: (setNum) => `Set ${setNum}`,
    setDoneLabel: (setNum) => `Set ${setNum} done`,
    restLabel: 'Rest',
    restStarted: (time) => `Rest started: ${time}`,
    restOver: 'Rest over - next set!',
    addRestTime: '+15 seconds',
    skipRest: 'Skip rest',
    restSound: 'Rest timer sound',
    soundOn: 'Sound on',
    storageErrorBanner:
      "We couldn't read your saved workouts, so nothing will be saved this session. Your data is not deleted. Please reload.",
    dataSectionTitle: 'Your data',
    dataSectionText: 'Your workouts and body measurements are saved only on this phone. Save a backup file now and then; it includes both.',
    backupButton: 'Back up my data',
    restoreButton: 'Restore from backup',
    backupUnavailable:
      "Backup is off for now: your saved workouts couldn't be read, so the file would be empty. You can still restore a backup.",
    backupSaved: (fileName) => `Backup file ${fileName} created. Look for it in your Downloads.`,
    backupFailed: "The backup file couldn't be created.",
    restoreConfirmTitle: 'Replace the data on this phone?',
    restoreFromFile: 'Backup file',
    restoreOnPhone: 'On this phone now',
    restoreOnPhoneUnreadable: "Couldn't be read",
    restoreBackupDate: (date) => `Made ${date}`,
    restoreUnknownDate: 'Date unknown',
    restoreCounts: (weeks, sets) => `${weeks} ${weeks === 1 ? 'week' : 'weeks'}, ${sets} ${sets === 1 ? 'set' : 'sets'} done`,
    restoreDropped: "Some damaged parts of the file can't be used and will be left out.",
    restoreWarning: 'This replaces the workout data now on this phone. A safety copy of the current data is kept on this phone.',
    restoreConfirmButton: 'Replace my data',
    restoreDone: 'Done! Your workouts were restored from the backup.',
    restoreErrors: {
      tooLarge: 'This file is too large (over 5 MB) to be a backup.',
      notJson: "This file can't be read as a backup.",
      wrongApp: "This file isn't a backup from this app.",
      wrongVersion: 'This backup comes from an unknown version of the app.',
      missingData: 'This backup file contains no workout data.',
      invalidData: "The workout data in this file can't be used.",
      readFailed: "The file couldn't be opened.",
      safetyCopyFailed: "A safety copy of your current data couldn't be saved, so nothing was changed.",
      saveFailed: "The restored data couldn't be saved on this phone, so nothing was changed.",
      noStorage: 'This browser blocks saving data, so nothing was changed.',
    },
    footerTitle: 'Aesthetic 5-Day Recomposition Hypertrophy System',
    footerSub: 'Hosted on GitHub & Deployed on Vercel • Cloudinary Media Engine',
    aboutTitle: "About Marcus' Hypertrophy Hub",
    aboutContent:
      "Hey, this is Marcus' personal hypertrophy hub. Built purely for fun, tracking the grind, and dialing in form. Using this split until the day I die. Follow along, train hard, and don't skip your sets.",
    close: 'Close',
    targetAnatomy: 'Target Anatomy',
    frontView: 'Front',
    backView: 'Back',
    primaryTarget: 'Primary',
    secondaryTarget: 'Secondary',
    tapMuscleNotice: 'Tap a muscle',

    weeklyReportBtn: 'Weekly report',
    saveImage: 'Save image',
    imageWorking: 'Drawing it…',
    imageSaved: 'Saved',
    imageFailed: "The image couldn't be made. Please try again.",
    reportDays: 'Days',
    reportExercises: 'Exercises',
    weeklyQuote:
      'Consistency compounds. Form stayed strict, zero sets skipped. Ready for progressive overload next week.',
    verifiedBadge: 'Verified Aesthetic Routine by Marcus',
    weekLabel: (n) => `Week ${n}`,
    weekSince: (date) => `since ${date}`,
    weekDatesUnknown: 'dates unknown',
    reportSetsTicked: (n) => `${n} ${n === 1 ? 'set' : 'sets'} ✓`,
    reportEmpty: 'The bar is still empty. Every set you log loads it, and your best sets show up here.',
    startNewWeekButton: 'Start new week',
    startNewWeekTitle: 'Start a new week?',
    startNewWeekText: 'This week will be saved to your history. A new empty week begins. Your personal bests are kept.',
    startNewWeekSummary: (week, sets) => `Week ${week} has ${sets} ${sets === 1 ? 'set' : 'sets'} done.`,
    startNewWeekEmpty: 'Nothing to save this week yet. Log at least one set first.',
    startNewWeekSavingOff: "Saving is off right now (your saved workouts couldn't be read), so a new week can't be started.",
    startNewWeekFailed: "The new week couldn't be saved on this phone, so nothing was changed.",
    updatedFromOtherTab: "Updated from another tab. Your last change here wasn't saved.",
    weekStartedElsewhere: 'Updated from another tab: a new week was already started there.',
    dismissNotice: 'Dismiss',
    historyTitle: 'Past weeks',
    historyEmpty: 'No past weeks yet.',
    historyEmptyHint: 'When you start a new week, the finished week appears here.',
    historyUnreadable: "Your saved weeks couldn't be read right now, so they can't be shown.",
    historyRowSets: (n) => `${n} ${n === 1 ? 'set' : 'sets'} done`,
    reportBrand: 'MARCUS HYPERTROPHY',
    bodyweightShort: 'BW',
    devLogTitle: 'Developer Log & Updates',
    swappedButton: 'Swapped',
    swapButtonLabel: (exercise) => `Swap exercise: ${exercise}`,
    swapTitle: 'Choose the exercise',
    swapCurrent: 'Current',
    swapProgramExercise: 'Program exercise',
    swapAlternative: 'Alternative',
    swapBlockedTicked: 'You already logged sets of this exercise this week. Undo them first, then swap.',
    swapConfirmClear: 'Weights and reps you typed for this exercise will be cleared.',
    swapConfirmButton: 'Swap and clear',
    swapNotAllowed: "This exercise can't be used here, so nothing was changed.",
    swapSame: 'This exercise is already selected.',
    swapSavingOff: "Saving is off right now (your saved workouts couldn't be read), so nothing was changed.",
    changeSaveFailed: "The change couldn't be saved on this phone, so nothing was changed.",
    updatedFromOtherTabNeutral: 'Updated with newer data from another tab.',
    remarkPlaceholder: 'Add a note (seat height, incline holes…)',
    remarkTitle: (exercise) => `Note for ${exercise}`,
    remarkHint: 'Up to 3 lines. Save empty to delete the note.',
    remarkSave: 'Save',
    restoreRemarksKept: 'Your saved remarks will be kept.',
    restoreRemarksReplaced: 'Your saved remarks will be replaced.',
    restoreBodyKept: 'Your body measurements will be kept.',
    restoreBodyReplaced: 'Your body measurements will be replaced.',
    remarkRowLabel: (exercise, remark) => (remark ? `Note for ${exercise}: ${remark}` : `Add a note for ${exercise}`),
    tagNames: { easy: 'Easy', good: 'Good', max: 'Max' },
    tagHelp: {
      easy: 'I could have done 3 or more extra reps',
      good: 'I had 1 to 2 reps left',
      max: 'I was at my limit, I could not do another rep / had to stop',
    },
    tagShort: { easy: '3+ reps left', good: '1–2 left', max: 'none left' },
    tagPromptQuestion: (setNum) => `How did set ${setNum} feel?`,
    setResultTicked: 'done',
    lastTimeLine: (date, result) => (date ? `Last (${date}): ${result}` : `Last: ${result}`),
    reportMaxOnSets: (setNumbers) => `Max on ${setNumbers.length === 1 ? 'set' : 'sets'} ${setNumbers.join(', ')}`,
    bodyTitle: 'Body',
    bodyPrivate: 'Saved only on this phone. Nothing is sent anywhere.',
    bodyAddEntry: 'Add entry',
    bodyEditEntry: 'Edit entry',
    bodyDate: 'Date',
    bodyWeight: 'Weight',
    bodyWaist: 'Waist',
    bodyHips: 'Hips',
    bodyOptional: 'optional',
    bodySave: 'Save entry',
    bodyReplaceQuestion: (day) => `Replace the entry for ${day}?`,
    bodyReplaceHas: (values) => `It has ${values}.`,
    bodyReplace: 'Replace',
    bodyDeleteQuestion: (day) => `Delete the entry for ${day}?`,
    bodyDelete: 'Delete',
    bodyEntries: (n) => `Entries (${n})`,
    bodyShowMore: (n) => `Show ${n} more`,
    bodyHeight: 'Height',
    bodyHeightNotSet: 'Not set',
    bodyEdit: 'Edit',
    bodyRemove: 'Remove',
    bodyWaistShort: (value) => `waist ${value}`,
    bodyHipsShort: (value) => `hips ${value}`,
    bodyProblem: {
      badDay: 'Choose a valid date.',
      future: "The date can't be in the future.",
      required: 'Enter your weight.',
      notNumber: 'Use numbers only, e.g. 72.4 or 72,4.',
      outOfRange: (field, low, high, unit) => `${{ weight: 'Weight', waist: 'Waist', hips: 'Hips', height: 'Height' }[field]} must be between ${low} and ${high} ${unit}.`,
    },
    bodyAtCap: 'You have 2,000 entries, the most this app keeps. Delete old entries to add new ones.',
    bodyChartTitle: 'Weight trend',
    bodyChartEmpty: 'Your weight chart appears here once you add entries.',
    bodyChartOne: 'Add an entry for another day to see the chart.',
    bodyChartFew: 'Fewer than 2 entries in this range. Pick a longer range.',
    bodyRangeLabel: 'Chart range',
    bodyRanges: { '30': '30 days', '90': '90 days', all: 'All' },
    bodyRangeAria: { '30': 'last 30 days', '90': 'last 90 days', all: 'all entries' },
    bodyLegendEntries: 'Entry',
    bodyLegendAverage: '7-entry average',
    bodyAverageLater: 'The 7-entry average line appears from your 7th entry.',
    bodyRead: (day, average) => (average ? `${day}, average ${average}` : day),
    bodySinceFirst: (day, change) => `Since first entry (${day}): ${change}`,
    bodyLast30: (change, from, to) => `Last 30 days: ${change} (${from} → ${to})`,
    bodyLast30NotEnough: 'Last 30 days: not enough entries',
    bodyChartAria: (range, n, from, to, low, high) =>
      `Weight chart, ${range}: ${n} entries from ${from} to ${to}, between ${low} and ${high}. Every entry is in the list below.`,
    weekProgress: (done, total) => `${done} of ${total} sets`,
    weekButtonLabel: (week, done, total) => `Week ${week}, ${done} of ${total} sets done. Open the weekly report`,
    menuButton: 'Menu',
    toLight: 'Switch to light mode',
    toDark: 'Switch to dark mode',
    plateDay: (n) => `DAY ${n}`,
    plateSets: (n) => `${n} SETS`,
    repsText: (reps) => reps.replace(/\/leg$/, ' a leg').replace(/ total$/, ' in total'),
    rowPlan: (sets, reps, extra) => `${sets} sets of ${reps}${extra ? `, ${extra}` : ''}`,
    rowLast: (weight) => `last ${weight}`,
    rowGoUp: (weight) => `go up to ${weight}`,
    rowPart: (done, total) => `${done} of ${total} sets done`,
    rowDone: 'Done',
    rowDoneTop: (result) => `Done, top set ${result}`,
    dayButtonLabel: (n, title, done, total) => `Day ${n}, ${title}, ${done} of ${total} sets done`,
    exerciseClose: 'Close exercise',
    videoPause: 'Pause the video',
    videoPlay: 'Play the video',
    videoPlace: 'Place in the video',
    bestLine: (result) => `Best: ${result}`,
    detailsButton: 'Details',
    logSet: (n) => `Log set ${n}`,
    saveSet: (n) => `Save set ${n}`,
    backToSet: (n) => `Back to set ${n}`,
    finishExercise: 'Close',
    undoSet: (n) => `Set ${n} was not done`,
    undo: 'Undo',
    bodyWeightBig: 'Body weight',
    repsWord: 'reps',
    repsAim: (reps) => `aim for ${reps}`,
    oneLess: 'One rep less',
    oneMore: 'One rep more',
    weightLabel: (unit) => `Weight in ${unit}`,
    switchUnit: (unit) => `Switch to ${unit}`,
    goUpHint: (reached, weight) => `Every set hit ${reached} last time. Go up to ${weight}`,
    setTab: (n) => `Set ${n}`,
    typeWeight: 'Type the weight',
    typeReps: 'Type the reps',
    keyDelete: 'Delete',
    keyDone: 'Done',
    keyPoint: 'Decimal point',
    restNextSet: (n, total, result) => `Next: set ${n} of ${total}, ${result}`,
    restNextExercise: (name) => `Next: ${name}`,
    restHide: 'Put the timer away',
    restShow: 'Show the timer',
    restOverShort: 'Next set!',
    newBest: 'New best',
    finishTitle: (n) => `Day ${n} done`,
    finishSets: 'Sets',
    finishVolume: 'Total lifted',
    finishTime: 'Time',
    finishMinutes: (n) => `${n} min`,
    finishLine: 'Three white lights: every set counted.',
    finishBack: 'Back to the week',
    finishReport: 'See your week',
    menuTitle: 'Menu',
    menuLanguage: 'Language',
    menuUnit: 'Weights in',
    menuSound: 'Rest sound',
    menuLook: 'Lights',
    lookDark: 'Dark',
    lookLight: 'Light',
    menuReset: 'Clear sets',
    menuAbout: 'About',
    switchOn: 'On',
    switchOff: 'Off',
    detailsLast: (date) => (date ? `Last time, ${date}` : 'Last time'),
    detailsBest: 'Best set',
    detailsNote: 'Your note',
    detailsNoteAdd: 'Add a note',
    detailsNoteEdit: 'Edit the note',
    detailsCue: 'How to do it',
    detailsNoCue: 'No description for this one yet.',
    detailsMuscles: 'Muscles',
    strengthTitle: 'Strength, week by week',
    strengthRepsTitle: 'Most reps, week by week',
    strengthEmpty: 'Log a set and your strength line starts here.',
    strengthOne: 'One week so far. The line starts with the second.',
    strengthRead: (week, estimate) => `Week ${week}${estimate ? `, about ${estimate} for one rep` : ''}`,
    strengthHelp: 'Drag along the line to read each week.',
    strengthAria: (from, to, weeks) => `Strength over ${weeks} weeks, from ${from} to ${to}`,
  },
  zh: {
    beginnerStandardText: '严格按日程执行训练。遵循视频中的动作标准，保质保量完成每一组与目标次数。',
    resetDay: '重置本日',
    resetModalTitle: '清空哪些记录？',
    resetModalText: '只会清空本周的记录。过去的每一周和您的最佳成绩都会保留。',
    resetCurrentDayBtn: (dayNum) => `清空第 ${dayNum} 天`,
    resetAllDaysBtn: '清空全部 5 天',
    cancel: '取消',
    dayPill: (dayNum) => `第 ${dayNum} 天`,
    sets: '组',
    reps: '次',
    setBtn: (setNum) => `第 ${setNum} 组`,
    setDoneLabel: (setNum) => `第 ${setNum} 组 已完成`,
    restLabel: '休息',
    restStarted: (time) => `开始休息：${time}`,
    restOver: '休息结束，开始下一组！',
    addRestTime: '+15 秒',
    skipRest: '跳过休息',
    restSound: '休息提示音',
    soundOn: '声音开',
    storageErrorBanner: '无法读取已保存的训练记录，本次使用期间不会保存任何内容。您的数据没有被删除，请刷新页面。',
    dataSectionTitle: '我的数据',
    dataSectionText: '训练记录和身体数据只保存在这台手机上。请不时保存一份备份文件，两者都会包含在内。',
    backupButton: '备份我的数据',
    restoreButton: '从备份恢复',
    backupUnavailable: '暂时无法备份：已保存的训练记录无法读取，备份文件会是空的。您仍然可以从备份恢复。',
    backupSaved: (fileName) => `已生成备份文件 ${fileName}，请在“下载”中查看。`,
    backupFailed: '无法生成备份文件。',
    restoreConfirmTitle: '用备份替换这台手机上的数据？',
    restoreFromFile: '备份文件',
    restoreOnPhone: '这台手机上现有',
    restoreOnPhoneUnreadable: '无法读取',
    restoreBackupDate: (date) => `备份时间：${date}`,
    restoreUnknownDate: '备份时间未知',
    restoreCounts: (weeks, sets) => `${weeks} 周，已完成 ${sets} 组`,
    restoreDropped: '文件中有部分损坏的内容无法使用，将被略过。',
    restoreWarning: '这会替换这台手机上现有的训练数据。当前数据会在手机上保留一份安全副本。',
    restoreConfirmButton: '替换我的数据',
    restoreDone: '完成！训练记录已从备份恢复。',
    restoreErrors: {
      tooLarge: '文件太大（超过 5 MB），不是有效的备份。',
      notJson: '无法读取这个文件，它不是有效的备份。',
      wrongApp: '这个文件不是本应用的备份。',
      wrongVersion: '这个备份来自未知版本的应用。',
      missingData: '这个备份文件里没有训练数据。',
      invalidData: '文件中的训练数据无法使用。',
      readFailed: '无法打开这个文件。',
      safetyCopyFailed: '无法保存当前数据的安全副本，因此没有做任何更改。',
      saveFailed: '无法在这台手机上保存恢复的数据，因此没有做任何更改。',
      noStorage: '此浏览器禁止保存数据，因此没有做任何更改。',
    },
    footerTitle: 'Marcus 5天美学形体增肌训练系统',
    footerSub: 'GitHub 开源 & Vercel 部署 • Cloudinary 高清视频引擎',
    aboutTitle: '关于 Marcus 增肌站',
    aboutContent:
      '嗨，这是 Marcus 的个人健美增肌站。纯属自娱自乐兼记录日常训练。这套 5 天分化计划我会一直练下去。跟着练、抓紧动作细节、别偷懒漏组。',
    close: '关闭',
    targetAnatomy: '解剖目标图',
    frontView: '正面',
    backView: '背面',
    primaryTarget: '主目标',
    secondaryTarget: '辅目标',
    tapMuscleNotice: '点按肌肉查看',

    weeklyReportBtn: '本周战报',
    saveImage: '保存图片',
    imageWorking: '正在生成…',
    imageSaved: '已保存',
    imageFailed: '图片生成失败，请再试一次。',
    reportDays: '天数',
    reportExercises: '动作',
    weeklyQuote: '自律铸就体态。动作标准，未漏一组。下周继续渐进超负荷！',
    verifiedBadge: 'Marcus 美学增肌认证战报',
    weekLabel: (n) => `第 ${n} 周`,
    weekSince: (date) => `${date} 起`,
    weekDatesUnknown: '日期未知',
    reportSetsTicked: (n) => `${n} 组 ✓`,
    reportEmpty: '杠铃还是空的。每记录一组就会加上重量，最佳成绩也会显示在这里。',
    startNewWeekButton: '开始新的一周',
    startNewWeekTitle: '开始新的一周？',
    startNewWeekText: '本周记录将保存到历史中，新的一周从空白开始。您的个人最佳记录会保留。',
    startNewWeekSummary: (week, sets) => `第 ${week} 周已完成 ${sets} 组。`,
    startNewWeekEmpty: '本周还没有可保存的内容。请先完成至少一组。',
    startNewWeekSavingOff: '目前无法保存（已保存的训练记录无法读取），因此不能开始新的一周。',
    startNewWeekFailed: '无法在这台手机上保存新的一周，因此没有做任何更改。',
    updatedFromOtherTab: '已从另一个标签页更新，您在此页的最后一次更改未保存。',
    weekStartedElsewhere: '已从另一个标签页更新：那里已经开始了新的一周。',
    dismissNotice: '关闭提示',
    historyTitle: '历史周',
    historyEmpty: '还没有过去的周。',
    historyEmptyHint: '开始新的一周后，已完成的一周会显示在这里。',
    historyUnreadable: '目前无法读取已保存的周记录，因此无法显示。',
    historyRowSets: (n) => `已完成 ${n} 组`,
    reportBrand: 'MARCUS 增肌站',
    bodyweightShort: '自重',
    devLogTitle: '开发者日志与更新',
    swappedButton: '已替换',
    swapButtonLabel: (exercise) => `替换动作：${exercise}`,
    swapTitle: '选择动作',
    swapCurrent: '当前',
    swapProgramExercise: '计划动作',
    swapAlternative: '替代动作',
    swapBlockedTicked: '本周您已记录过这个动作的组数。请先撤销，再替换。',
    swapConfirmClear: '您为这个动作输入的重量和次数将被清除。',
    swapConfirmButton: '替换并清除',
    swapNotAllowed: '这个动作不能用在这里，因此没有做任何更改。',
    swapSame: '已经选择了这个动作。',
    swapSavingOff: '目前无法保存（已保存的训练记录无法读取），因此没有做任何更改。',
    changeSaveFailed: '无法在这台手机上保存这项更改，因此没有做任何更改。',
    updatedFromOtherTabNeutral: '已使用另一个标签页中较新的数据更新。',
    remarkPlaceholder: '添加备注（座椅高度、上斜孔位…）',
    remarkTitle: (exercise) => `${exercise} 的备注`,
    remarkHint: '最多 3 行。清空后保存即可删除备注。',
    remarkSave: '保存',
    restoreRemarksKept: '您保存的备注会保留。',
    restoreRemarksReplaced: '您保存的备注会被替换。',
    restoreBodyKept: '您的身体数据会保留。',
    restoreBodyReplaced: '您的身体数据会被替换。',
    remarkRowLabel: (exercise, remark) => (remark ? `${exercise} 的备注：${remark}` : `为 ${exercise} 添加备注`),
    tagNames: { easy: '轻松', good: '刚好', max: '极限' },
    tagHelp: {
      easy: '我还能再多做 3 次或更多',
      good: '我还剩 1 到 2 次的余力',
      max: '我已到极限，再也做不了一次／只能停下',
    },
    tagShort: { easy: '还剩 3+ 次', good: '还剩 1–2 次', max: '一次都不剩' },
    tagPromptQuestion: (setNum) => `第 ${setNum} 组感觉如何？`,
    setResultTicked: '已完成',
    lastTimeLine: (date, result) => (date ? `上次（${date}）：${result}` : `上次：${result}`),
    reportMaxOnSets: (setNumbers) => `第 ${setNumbers.join('、')} 组到达极限`,
    bodyTitle: '身体数据',
    bodyPrivate: '仅保存在这台手机上，不会发送到任何地方。',
    bodyAddEntry: '添加记录',
    bodyEditEntry: '编辑记录',
    bodyDate: '日期',
    bodyWeight: '体重',
    bodyWaist: '腰围',
    bodyHips: '臀围',
    bodyOptional: '可选',
    bodySave: '保存记录',
    bodyReplaceQuestion: (day) => `替换 ${day} 的记录？`,
    bodyReplaceHas: (values) => `该记录为：${values}。`,
    bodyReplace: '替换',
    bodyDeleteQuestion: (day) => `删除 ${day} 的记录？`,
    bodyDelete: '删除',
    bodyEntries: (n) => `记录（${n}）`,
    bodyShowMore: (n) => `再显示 ${n} 条`,
    bodyHeight: '身高',
    bodyHeightNotSet: '未填写',
    bodyEdit: '编辑',
    bodyRemove: '移除',
    bodyWaistShort: (value) => `腰围 ${value}`,
    bodyHipsShort: (value) => `臀围 ${value}`,
    bodyProblem: {
      badDay: '请选择有效的日期。',
      future: '日期不能晚于今天。',
      required: '请输入体重。',
      notNumber: '只能输入数字，例如 72.4 或 72,4。',
      outOfRange: (field, low, high, unit) => `${{ weight: '体重', waist: '腰围', hips: '臀围', height: '身高' }[field]}须在 ${low} 到 ${high} ${unit} 之间。`,
    },
    bodyAtCap: '已有 2,000 条记录，已达上限。请删除旧记录后再添加。',
    bodyChartTitle: '体重趋势',
    bodyChartEmpty: '添加记录后，这里会显示体重图表。',
    bodyChartOne: '再添加另一天的记录即可看到图表。',
    bodyChartFew: '此范围内的记录少于 2 条，请选择更长的范围。',
    bodyRangeLabel: '图表范围',
    bodyRanges: { '30': '30 天', '90': '90 天', all: '全部' },
    bodyRangeAria: { '30': '最近 30 天', '90': '最近 90 天', all: '全部记录' },
    bodyLegendEntries: '每次记录',
    bodyLegendAverage: '7次记录平均',
    bodyAverageLater: '从第 7 次记录起显示 7次记录平均线。',
    bodyRead: (day, average) => (average ? `${day}，平均 ${average}` : day),
    bodySinceFirst: (day, change) => `自首次记录（${day}）以来：${change}`,
    bodyLast30: (change, from, to) => `最近 30 天：${change}（${from} → ${to}）`,
    bodyLast30NotEnough: '最近 30 天：记录不足',
    bodyChartAria: (range, n, from, to, low, high) => `体重图表，${range}：${from} 至 ${to} 共 ${n} 条记录，介于 ${low} 与 ${high} 之间。每条记录都列在下方。`,
    weekProgress: (done, total) => `${done} / ${total} 组`,
    weekButtonLabel: (week, done, total) => `第 ${week} 周，已完成 ${done} / ${total} 组。打开本周战报`,
    menuButton: '菜单',
    toLight: '切换到浅色',
    toDark: '切换到深色',
    plateDay: (n) => `第 ${n} 天`,
    plateSets: (n) => `${n} 组`,
    repsText: (reps) => (/\/leg$/.test(reps) ? `每腿 ${reps.replace(/\/leg$/, '')} 次` : / total$/.test(reps) ? `共 ${reps.replace(/ total$/, '')} 次` : `每组 ${reps} 次`),
    rowPlan: (sets, reps, extra) => `${sets} 组，${reps}${extra ? `，${extra}` : ''}`,
    rowLast: (weight) => `上次 ${weight}`,
    rowGoUp: (weight) => `可加到 ${weight}`,
    rowPart: (done, total) => `已完成 ${done} / ${total} 组`,
    rowDone: '已完成',
    rowDoneTop: (result) => `已完成，最重 ${result}`,
    dayButtonLabel: (n, title, done, total) => `第 ${n} 天，${title}，已完成 ${done} / ${total} 组`,
    exerciseClose: '关闭动作',
    videoPause: '暂停视频',
    videoPlay: '播放视频',
    videoPlace: '视频位置',
    bestLine: (result) => `最佳：${result}`,
    detailsButton: '详情',
    logSet: (n) => `完成第 ${n} 组`,
    saveSet: (n) => `保存第 ${n} 组`,
    backToSet: (n) => `回到第 ${n} 组`,
    finishExercise: '关闭',
    undoSet: (n) => `第 ${n} 组其实没做`,
    undo: '撤销',
    bodyWeightBig: '自重',
    repsWord: '次',
    repsAim: (reps) => `目标：${reps}`,
    oneLess: '少一次',
    oneMore: '多一次',
    weightLabel: (unit) => `重量（${unit}）`,
    switchUnit: (unit) => `切换到 ${unit}`,
    goUpHint: (reached, weight) => `上次每组都做满 ${reached} 次，加到 ${weight}`,
    setTab: (n) => `第 ${n} 组`,
    typeWeight: '输入重量',
    typeReps: '输入次数',
    keyDelete: '删除',
    keyDone: '完成',
    keyPoint: '小数点',
    restNextSet: (n, total, result) => `下一组：第 ${n} / ${total} 组，${result}`,
    restNextExercise: (name) => `下一个：${name}`,
    restHide: '收起计时',
    restShow: '显示计时',
    restOverShort: '下一组！',
    newBest: '新纪录',
    finishTitle: (n) => `第 ${n} 天完成`,
    finishSets: '组数',
    finishVolume: '总重量',
    finishTime: '用时',
    finishMinutes: (n) => `${n} 分钟`,
    finishLine: '三盏白灯：每一组都算数。',
    finishBack: '回到本周',
    finishReport: '查看本周战报',
    menuTitle: '菜单',
    menuLanguage: '语言',
    menuUnit: '重量单位',
    menuSound: '休息提示音',
    menuLook: '灯光',
    lookDark: '深色',
    lookLight: '浅色',
    menuReset: '清空记录',
    menuAbout: '关于',
    switchOn: '开',
    switchOff: '关',
    detailsLast: (date) => (date ? `上次，${date}` : '上次'),
    detailsBest: '最佳一组',
    detailsNote: '备注',
    detailsNoteAdd: '添加备注',
    detailsNoteEdit: '修改备注',
    detailsCue: '动作要领',
    detailsNoCue: '这个动作还没有说明。',
    detailsMuscles: '目标肌群',
    strengthTitle: '每周力量',
    strengthRepsTitle: '每周最多次数',
    strengthEmpty: '完成一组后，力量曲线从这里开始。',
    strengthOne: '目前只有一周，从第二周起会连成线。',
    strengthRead: (week, estimate) => `第 ${week} 周${estimate ? `，约等于单次 ${estimate}` : ''}`,
    strengthHelp: '沿着曲线拖动，查看每一周。',
    strengthAria: (from, to, weeks) => `${weeks} 周的力量变化，从 ${from} 到 ${to}`,
  },
};

export interface ExerciseTranslation {
  name: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  coachingCue: string;
}

export interface DayTranslation {
  title: string;
  focus: string;
  description: string;
}

export const dayTranslationsZh: Record<string, DayTranslation> = {
  'day-1': {
    title: '第一天：上肢 A',
    focus: '上肢肥大 & 上胸/背阔偏置',
    description: '重点强化上胸、背阔肌、三角肌前束与双臂，保持标准轨迹。',
  },
  'day-2': {
    title: '第二天：下肢 A',
    focus: '股四头肌 & 腘绳肌基础',
    description: '复合推腿与腘绳肌髋屈伸重负荷结合。',
  },
  'day-3': {
    title: '第三天：推特化 (+ 腹肌 A)',
    focus: '胸肌、肩中束、三头肌 & 腹肌下部',
    description: '针对推系肌群孤立增肌，配合核心下部撕裂。',
  },
  'day-4': {
    title: '第四天：拉特化 (+ 腹肌 B)',
    focus: '背部厚度、肩后束、前臂 & 斜腹肌',
    description: '打造 V 型倒三角厚度与前臂强握力，配合斜腹肌雕琢。',
  },
  'day-5': {
    title: '第五天：下肢 B',
    focus: '后链链条 & 股四头肌泵感力竭',
    description: '强化腘绳肌、臀肌与竖脊肌后链，辅以股四头肌离心泵感。',
  },
};

export const exerciseTranslationsZh: Record<string, ExerciseTranslation> = {
  'incline-db-press': {
    name: '上斜哑铃卧推',
    primaryMuscles: ['上胸 (锁骨头)'],
    secondaryMuscles: ['三角肌前束', '肱三头肌'],
    coachingCue: '大臂与躯干夹角保持约 45-60°，沉肩夹背，顶部充分挤压上胸。',
  },
  'lat-pulldown': {
    name: '高位下拉',
    primaryMuscles: ['背阔肌'],
    secondaryMuscles: ['上背肌群', '肱二头肌'],
    coachingCue: '驱动双肘垂直向下压入裤兜方向，避免身体过度后仰代偿。',
  },
  'machine-shoulder-press': {
    name: '器械推肩',
    primaryMuscles: ['三角肌前束'],
    secondaryMuscles: ['三角肌中束', '肱三头肌'],
    coachingCue: '控制离心缓慢下放至下巴高度，再垂直发力推起。',
  },
  'one-arm-dumbbell-row': {
    name: '单臂哑铃划船',
    primaryMuscles: ['中下背阔肌'],
    secondaryMuscles: ['菱形肌', '核心稳定肌'],
    coachingCue: '向髋关节褶皱方向拉动哑铃，保持躯干稳定与脊柱中立。',
  },
  'rope-cable-tricep-pushdown': {
    name: '绳索三头下压',
    primaryMuscles: ['肱三头肌 (外侧头与内侧头)'],
    secondaryMuscles: [],
    coachingCue: '大臂紧贴肋骨锁定；底部完全伸展时向两侧外展绳索。',
  },
  'incline-db-supinated-wrist-curl': {
    name: '上斜哑铃旋前弯举',
    primaryMuscles: ['肱二头肌 (长头)'],
    secondaryMuscles: ['前臂'],
    coachingCue: '起始掌心相对，向上弯举过程中用力向外旋转手腕挤压二头肌。',
  },
  'leg-press': {
    name: '倒蹬机 Leg Press',
    primaryMuscles: ['股四头肌'],
    secondaryMuscles: ['臀大肌', '内收肌群'],
    coachingCue: '深度下放至膝关节呈 90°，切勿让臀部离开靠背。',
  },
  'rdl': {
    name: '罗马尼亚硬拉 (RDL)',
    primaryMuscles: ['腘绳肌'],
    secondaryMuscles: ['臀大肌', '竖脊肌'],
    coachingCue: '以髋关节为轴做折叠屈髋，臀部向后推，膝盖微屈保持张力。',
  },
  'bulgarian-split-squat': {
    name: '保加利亚分腿蹲',
    primaryMuscles: ['股四头肌', '臀大肌'],
    secondaryMuscles: ['臀中肌稳定肌'],
    coachingCue: '躯干微前倾偏置臀部发力；后腿膝盖垂直下沉接近地面。',
  },
  'seated-leg-curl': {
    name: '坐姿腿弯举',
    primaryMuscles: ['腘绳肌 (屈膝)'],
    secondaryMuscles: [],
    coachingCue: '压板紧锁大腿；控制节奏拉动脚踝下收至座位底部。',
  },
  'standing-calf-raises': {
    name: '站姿提踵',
    primaryMuscles: ['小腿腓肠肌'],
    secondaryMuscles: ['比目鱼肌'],
    coachingCue: '底部保持 2 秒充分拉伸，脚掌发力顶峰收缩 1 秒。',
  },
  'flat-db-press': {
    name: '平板哑铃卧推',
    primaryMuscles: ['胸大肌中下部'],
    secondaryMuscles: ['三角肌前束', '肱三头肌'],
    coachingCue: '保持自然拱背，双脚踩实地面，于胸前上方推起哑铃。',
  },
  'standing-cable-fly': {
    name: '站姿绳索夹胸',
    primaryMuscles: ['胸大肌'],
    secondaryMuscles: ['三角肌前束'],
    coachingCue: '想象环抱大树；注意力集中在双臂二头肌在胸前靠近。',
  },
  'btb-lateral-raise': {
    name: '背后绳索侧平举',
    primaryMuscles: ['三角肌中束'],
    secondaryMuscles: [],
    coachingCue: '滑轮定于手腕高度；向两侧弧线扫出手臂，减少斜方肌耸肩。',
  },
  'cable-overhead-tricep-extension': {
    name: '绳索过顶三头伸展',
    primaryMuscles: ['肱三头肌 (长头)'],
    secondaryMuscles: [],
    coachingCue: '肘部固定于耳侧上方；头部后方深度拉伸后再发力伸展。',
  },
  'reverse-crunch-abs-a': {
    name: '反向卷腹',
    primaryMuscles: ['腹直肌下部'],
    secondaryMuscles: ['屈髋肌'],
    coachingCue: '尾骨向上卷起离开垫子朝向肋骨；切勿靠甩腿借力。',
  },
  'decline-ab-crunch': {
    name: '下斜卷腹',
    primaryMuscles: ['腹直肌上部'],
    secondaryMuscles: ['核心稳定肌'],
    coachingCue: '胸椎控制屈曲；将肋骨向下卷向盆骨，底部感受深度拉伸。',
  },
  'seated-cable-row': {
    name: '坐姿绳索划船',
    primaryMuscles: ['上背肌群 (菱形肌、斜方肌中束)'],
    secondaryMuscles: ['三角肌后束', '背阔肌', '二头肌'],
    coachingCue: '先收拢肩胛骨启动，随后将手柄拉向胸骨方向。',
  },
  'straight-arm-cable-pulldown': {
    name: '直臂绳索下拉',
    primaryMuscles: ['背阔肌'],
    secondaryMuscles: ['大圆肌', '核心'],
    coachingCue: '躯干微前倾；双臂保持直臂僵直，沿弧线压至大腿前侧。',
  },
  'cable-facepull': {
    name: '绳索面拉',
    primaryMuscles: ['三角肌后束', '肩袖肌群'],
    secondaryMuscles: ['斜方肌上束'],
    coachingCue: '将绳索拉向鼻梁/前额高度，双手外旋向后过耳。',
  },
  'db-hammer-curl': {
    name: '哑铃锤式弯举',
    primaryMuscles: ['肱肌', '肱桡肌'],
    secondaryMuscles: ['肱二头肌'],
    coachingCue: '全程保持大拇指朝上的中立握法；严禁前后晃动肩膀借力。',
  },
  'seated-db-supinated-wrist-curls': {
    name: '坐姿哑铃正握腕弯举',
    primaryMuscles: ['前臂屈肌群'],
    secondaryMuscles: ['握力'],
    coachingCue: '前臂平放在大腿上，手腕向上弯举并缓慢控节奏下放。',
  },
  'seated-db-pronated-wrist-curls': {
    name: '坐姿哑铃反握腕弯举',
    primaryMuscles: ['前臂伸肌群'],
    secondaryMuscles: ['握力'],
    coachingCue: '掌心朝下，在严格控制下将手背向上抬起朝向天花板。',
  },
  'bicycle-crunches': {
    name: '慢速交叉卷腹 (单车卷腹)',
    primaryMuscles: ['腹斜肌'],
    secondaryMuscles: ['腹直肌'],
    coachingCue: '2秒节奏、顶峰停顿1秒；用肩膀（而非肘部）靠近对侧膝盖。',
  },
  'reverse-crunch-abs-b': {
    name: '反向卷腹',
    primaryMuscles: ['腹直肌下部'],
    secondaryMuscles: ['屈髋肌'],
    coachingCue: '控制尾骨平稳抬起；下放离心过程严禁依赖惯性。',
  },
  'rdl-lower-b': {
    name: '罗马尼亚硬拉 (RDL)',
    primaryMuscles: ['腘绳肌'],
    secondaryMuscles: ['臀大肌', '竖脊肌'],
    coachingCue: '向后加载髋关节，体会腘绳肌强烈拉伸感，收紧臀部锁定。',
  },
  'seated-leg-curl-lower-b': {
    name: '坐姿腿弯举',
    primaryMuscles: ['腘绳肌 (屈膝)'],
    secondaryMuscles: ['小腿'],
    coachingCue: '脚尖微朝向胫骨，保持 3 秒慢节奏离心下放。',
  },
  'leg-press-lower-b': {
    name: '倒蹬机 Leg Press',
    primaryMuscles: ['股四头肌'],
    secondaryMuscles: ['臀大肌', '内收肌群'],
    coachingCue: '双脚与肩同宽踩在踏板中部；中脚掌发力，切勿锁死膝盖。',
  },
  'seated-leg-extension': {
    name: '腿伸展 (踢腿机)',
    primaryMuscles: ['股直肌 & 股四头肌泵感'],
    secondaryMuscles: [],
    coachingCue: '顶点伸直锁定位置停顿 1 秒挤压股四头肌，再缓慢下放。',
  },
  '45-degree-back-extension': {
    name: '45度山羊挺身 (背伸展)',
    primaryMuscles: ['竖脊肌', '臀大肌'],
    secondaryMuscles: ['腘绳肌上部'],
    coachingCue: '以髋部折叠；顶部保持脊柱中立或微含胸以偏置臀大肌与下背。',
  },
};
