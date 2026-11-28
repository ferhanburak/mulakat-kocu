jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { DEFAULT: 3 },
}));

import * as N from 'expo-notifications';
import { setLang } from '@/lib/i18n';
import { cancelReminders, enableReminders, scheduleReminders } from '@/lib/reminders';

const sched = N.scheduleNotificationAsync as jest.Mock;
const dates = () => sched.mock.calls.map((c) => (c[0].trigger.date as Date));

beforeEach(() => {
  jest.clearAllMocks();
  setLang('tr');
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 5, 10, 10, 0, 0)); // 10:00 local
});
afterEach(() => jest.useRealTimers());

describe('MLK-MOB-015 practice reminders', () => {
  it('enableReminders returns true when permission is already granted', async () => {
    (N.getPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
    await expect(enableReminders()).resolves.toBe(true);
    expect(N.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('enableReminders asks for permission and returns the answer; errors give false', async () => {
    (N.getPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    (N.requestPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    await expect(enableReminders()).resolves.toBe(false);
    (N.requestPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
    await expect(enableReminders()).resolves.toBe(true);
    (N.getPermissionsAsync as jest.Mock).mockRejectedValue(new Error('x'));
    await expect(enableReminders()).resolves.toBe(false);
  });

  it('schedules one reminder per remaining day, clearing old ones first', async () => {
    await scheduleReminders(20, 0, false);
    expect(N.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
    expect(sched).toHaveBeenCalledTimes(7);
    expect(dates().every((d) => d.getHours() === 20 && d.getMinutes() === 0)).toBe(true);
  });

  it('skips today when the hour has already passed', async () => {
    await scheduleReminders(8, 0, false);
    expect(sched).toHaveBeenCalledTimes(6);
    expect(dates()[0].getDate()).toBe(11);
  });

  it('skips today when the user already practised', async () => {
    await scheduleReminders(20, 3, true);
    expect(sched).toHaveBeenCalledTimes(6);
    expect(dates()[0].getDate()).toBe(11);
  });

  it('warns about the streak only while it can still be saved', async () => {
    await scheduleReminders(20, 4, false);
    const titles = sched.mock.calls.map((c) => c[0].content.title as string);
    expect(titles[0]).toContain('4 günlük');
    expect(titles[1]).not.toContain('4 günlük');
    sched.mockClear();
    await scheduleReminders(20, 4, true);
    const t2 = sched.mock.calls.map((c) => c[0].content.title as string);
    expect(t2[0]).toContain('4 günlük'); // tomorrow
    expect(t2[1]).not.toContain('4 günlük');
  });

  it('uses the English streak text in English', async () => {
    setLang('en');
    await scheduleReminders(20, 2, false);
    expect(sched.mock.calls[0][0].content.title).toContain('2-day streak');
  });

  it('cancelReminders cancels everything', async () => {
    await cancelReminders();
    expect(N.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
  });
});
