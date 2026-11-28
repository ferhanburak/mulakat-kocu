jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/lib/supabase', () => ({ supabase: { auth: {}, from: jest.fn(), rpc: jest.fn() } }));
jest.mock('expo-linking', () => ({ createURL: (p: string) => p }));
jest.mock('expo-web-browser', () => ({}));
jest.mock('@/lib/reminders', () => ({ scheduleReminders: jest.fn(), cancelReminders: jest.fn() }));

import { dayKey, levelOf, quizXp, TIMED_BONUS_XP, TIMED_SECONDS } from '@/lib/store';

describe('MLK-MOB-014 store scoring helpers', () => {
  it('dayKey is a non-padded local y-m-d key', () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-1-5');
    expect(dayKey(new Date(2026, 11, 31))).toBe('2026-12-31');
  });

  it('levelOf gives a new level every 100 XP starting at 1', () => {
    expect(levelOf(0)).toBe(1);
    expect(levelOf(99)).toBe(1);
    expect(levelOf(100)).toBe(2);
    expect(levelOf(1000)).toBe(11);
  });

  it('quizXp is 5 base plus 3 per correct answer', () => {
    expect(quizXp(0)).toBe(5);
    expect(quizXp(4)).toBe(17);
  });

  it('timed mode constants are positive', () => {
    expect(TIMED_SECONDS).toBeGreaterThan(0);
    expect(TIMED_BONUS_XP).toBeGreaterThan(0);
  });
});
