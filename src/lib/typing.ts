// Typing a weight or the reps on the app's own keypad. Pure: key by key, and what it means as a number.
export interface Typing {
  field: 'weight' | 'reps';
  before: string; // the value when the keypad opened
  text: string; // as typed so far
  isFresh: boolean; // nothing typed yet: the first digit replaces the old number
}

export const startTyping = (field: Typing['field'], before: string): Typing => ({ field, before, text: before, isFresh: true });

const LONGEST = { weight: /^\d{0,4}(\.\d{0,2})?$/, reps: /^\d{0,3}$/ };

// key: a digit, '.' or 'delete'
export const typeKey = (typing: Typing, key: string): Typing => {
  const text = typing.isFresh ? '' : typing.text;
  if (key === 'delete') return { ...typing, isFresh: false, text: text.slice(0, -1) };
  if (key === '.' && typing.field === 'reps') return typing;
  const next = key === '.' && text === '' ? '0.' : text + key;
  return LONGEST[typing.field].test(next) ? { ...typing, isFresh: false, text: next } : typing;
};

// The value to use. Weight zero is body weight (''); nothing typed, or zero reps, keeps the old value.
export const typedValue = ({ field, before, text, isFresh }: Typing): string => {
  if (isFresh || text === '') return before;
  const number = Number(text);
  if (number === 0) return field === 'weight' ? '' : before;
  return String(number);
};
