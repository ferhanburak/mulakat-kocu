import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const maybeSingle = jest.fn();
const upsert = jest.fn();
const mockFrom = jest.fn();
jest.mock('@/lib/supabase', () => ({ supabase: { from: (...a: unknown[]) => mockFrom(...a) } }));

import { hasPendingPush, markPending, pullProgress, pushProgress } from '@/lib/cloud';

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  mockFrom.mockReturnValue({ select: () => ({ eq: () => ({ maybeSingle }) }), upsert });
});

describe('MLK-MOB-011 cloud progress sync', () => {
  it('pullProgress returns the progress document', async () => {
    maybeSingle.mockResolvedValue({ data: { progress: { xp: 5 } }, error: null });
    await expect(pullProgress('u1')).resolves.toEqual({ xp: 5 });
  });

  it('pullProgress returns null when there is no row or empty progress', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });
    await expect(pullProgress('u1')).resolves.toBeNull();
    maybeSingle.mockResolvedValue({ data: { progress: null }, error: null });
    await expect(pullProgress('u1')).resolves.toBeNull();
  });

  it('pullProgress returns undefined on a server/network error (keep local data)', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: { message: 'offline' } });
    await expect(pullProgress('u1')).resolves.toBeUndefined();
  });

  it('pushProgress upserts id, name, progress and clears the pending flag on success', async () => {
    await markPending();
    expect(await hasPendingPush()).toBe(true);
    upsert.mockResolvedValue({ error: null });
    await expect(pushProgress('u1', 'Ayşe', { xp: 1 })).resolves.toBe(true);
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ id: 'u1', name: 'Ayşe', progress: { xp: 1 }, updated_at: expect.any(String) }));
    expect(await hasPendingPush()).toBe(false);
  });

  it('pushProgress returns false and keeps the pending flag on failure', async () => {
    await markPending();
    upsert.mockResolvedValue({ error: { message: 'x' } });
    await expect(pushProgress('u1', 'A', {})).resolves.toBe(false);
    expect(await hasPendingPush()).toBe(true);
  });

  it('hasPendingPush is false by default', async () => {
    expect(await hasPendingPush()).toBe(false);
  });
});
