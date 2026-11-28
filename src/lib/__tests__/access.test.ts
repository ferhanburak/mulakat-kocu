import { professions } from '@/data/professions';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const mockStore = { session: null as unknown, stats: { interviews: 0 } };
jest.mock('@/lib/store', () => ({ useStore: () => mockStore }));

import { GUEST_INTERVIEWS, useAccess } from '@/lib/access';

const track = professions[0].tracks[0];
const first = track.units[0].id;
const second = track.units[1].id;

describe('MLK-MOB-012 guest access limits', () => {
  it('guest may open only the first unit of a track', () => {
    mockStore.session = { mode: 'guest', since: 'x' };
    mockStore.stats = { interviews: 0 };
    const a = useAccess();
    expect(a.guest).toBe(true);
    expect(a.canOpenUnit(first)).toBe(true);
    expect(a.canOpenUnit(second)).toBe(false);
    expect(a.canOpenUnit('does-not-exist')).toBe(false);
  });

  it('guest gets GUEST_INTERVIEWS interviews, then they are blocked', () => {
    mockStore.session = { mode: 'guest', since: 'x' };
    mockStore.stats = { interviews: GUEST_INTERVIEWS - 1 };
    expect(useAccess().interviewsLeft).toBe(1);
    expect(useAccess().interviewBlock(first)).toBeNull();
    mockStore.stats = { interviews: GUEST_INTERVIEWS };
    expect(useAccess().interviewsLeft).toBe(0);
    expect(useAccess().interviewBlock(first)).toBe('interviews');
    mockStore.stats = { interviews: GUEST_INTERVIEWS + 10 };
    expect(useAccess().interviewsLeft).toBe(0);
  });

  it('a locked unit is reported as "unit" before the interview limit', () => {
    mockStore.session = { mode: 'guest', since: 'x' };
    mockStore.stats = { interviews: 99 };
    expect(useAccess().interviewBlock(second)).toBe('unit');
  });

  it('guest cannot use daily question or review; signed-in user can and is unlimited', () => {
    mockStore.session = { mode: 'guest', since: 'x' };
    expect(useAccess().canDaily).toBe(false);
    expect(useAccess().canReview).toBe(false);
    mockStore.session = { mode: 'user', account: { id: 'u' } };
    mockStore.stats = { interviews: 500 };
    const a = useAccess();
    expect(a.guest).toBe(false);
    expect(a.canDaily).toBe(true);
    expect(a.canReview).toBe(true);
    expect(a.interviewsLeft).toBe(Infinity);
    expect(a.canOpenUnit(second)).toBe(true);
    expect(a.interviewBlock(second)).toBeNull();
  });
});
