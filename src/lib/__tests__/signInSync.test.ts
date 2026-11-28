jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/lib/supabase', () => ({ supabase: { auth: {}, from: jest.fn(), rpc: jest.fn() } }));
jest.mock('expo-linking', () => ({ createURL: (p: string) => p }));
jest.mock('expo-web-browser', () => ({}));
jest.mock('@/lib/reminders', () => ({ scheduleReminders: jest.fn(), cancelReminders: jest.fn() }));

import { signInState, type Progress } from '@/lib/store';

const account = { id: 'u1', name: 'Ada', email: 'ada@example.com', createdAt: '2026-01-01T00:00:00Z' };
// Guest progress on this device before signing in.
const guest = {
  xp: 15,
  streak: 1,
  session: { mode: 'guest', since: '2026-11-28T10:00:00Z' },
  reminder: { enabled: true, hour: 9 },
  voice: false,
  profile: null,
} as unknown as Progress;

describe('MLK-MOB-011 cloud sync when signing in', () => {
  it('existing account: the cloud copy replaces device progress and nothing is uploaded', () => {
    const r = signInState(guest, account, { xp: 900, streak: 12, profile: { professionId: 'p' } });
    expect(r.next.xp).toBe(900);
    expect(r.next.session).toEqual({ mode: 'user', account });
    expect(r.next.reminder).toEqual({ enabled: true, hour: 9 }); // device setting stays
    expect(r.canPush).toBe(true);
    expect(r.synced).not.toBeNull(); // equals the cloud copy, so no push follows
  });

  it('new account: device progress is uploaded', () => {
    const r = signInState(guest, account, null);
    expect(r.next.xp).toBe(15);
    expect(r.canPush).toBe(true);
    expect(r.synced).toBeNull();
  });

  it('cloud unreachable: device progress is kept but not uploaded over the account', () => {
    const r = signInState(guest, account, undefined);
    expect(r.next.xp).toBe(15);
    expect(r.next.session).toEqual({ mode: 'user', account });
    expect(r.canPush).toBe(false);
  });
});
