import { describe, expect, it } from 'vitest';
import { startTyping, typeKey, typedValue } from './typing';

const type = (field: 'weight' | 'reps', before: string, keys: string) => [...keys].reduce((typing, key) => typeKey(typing, key === '<' ? 'delete' : key), startTyping(field, before));

describe('typing on the keypad', () => {
  it('the first key replaces the number, the next ones add to it', () => {
    expect(type('weight', '60', '7').text).toBe('7');
    expect(type('weight', '60', '72.5').text).toBe('72.5');
  });
  it('delete takes the last digit; the first press clears it all', () => {
    expect(type('weight', '60', '<').text).toBe('');
    expect(type('weight', '60', '725<').text).toBe('72');
  });
  it('allows one point and two decimals for weights, none for reps', () => {
    expect(type('weight', '', '62.55.5').text).toBe('62.55');
    expect(type('weight', '', '.5').text).toBe('0.5');
    expect(type('reps', '', '1.2').text).toBe('12');
  });
  it('stops at sensible lengths', () => {
    expect(type('weight', '', '123456').text).toBe('1234');
    expect(type('reps', '', '1234').text).toBe('123');
  });
  it('gives the number to save: tidy, zero weight is body weight, empty keeps what was there', () => {
    expect(typedValue(type('weight', '60', '62.'))).toBe('62');
    expect(typedValue(type('weight', '60', '062.50'))).toBe('62.5');
    expect(typedValue(type('weight', '60', '0'))).toBe('');
    expect(typedValue(startTyping('weight', '132.3'))).toBe('132.3');
    expect(typedValue(type('weight', '60', '<'))).toBe('60');
    expect(typedValue(type('reps', '8', '012'))).toBe('12');
    expect(typedValue(type('reps', '8', '0'))).toBe('8');
    expect(typedValue(type('reps', '8', '<'))).toBe('8');
  });
});
