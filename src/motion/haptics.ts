// A short tap of the phone's vibration motor. Phones without it (iPhone) simply stay silent.
export const buzz = (pattern: number | number[]) => {
  try {
    // Before the first tap browsers refuse it with a warning in the console
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    navigator.vibrate?.(pattern);
  } catch (e) {
    // no vibration is fine
  }
};
