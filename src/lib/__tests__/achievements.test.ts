import { professions } from '@/data/professions';
import { ACHIEVEMENTS, EMPTY_STATS, isDone } from '@/lib/achievements';
import { PASS_SCORE } from '@/lib/evaluator';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const snap = (stats = {}, xp = 0, bestByUnit: Record<string, number> = {}) => ({ stats: { ...EMPTY_STATS, ...stats }, xp, bestByUnit });
const get = (id: string) => ACHIEVEMENTS.find((a) => a.id === id)!;

describe('MLK-MOB-013 achievements', () => {
  it('ids are unique and titles exist in both languages', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    for (const a of ACHIEVEMENTS) {
      expect(a.title.tr && a.title.en && a.desc.tr && a.desc.en).toBeTruthy();
    }
  });

  it('nothing is unlocked with empty progress', () => {
    expect(ACHIEVEMENTS.filter((a) => isDone(a, snap()))).toEqual([]);
  });

  it('thresholds unlock exactly at the target', () => {
    expect(isDone(get('seri-3'), snap({ maxStreak: 2 }))).toBe(false);
    expect(isDone(get('seri-3'), snap({ maxStreak: 3 }))).toBe(true);
    expect(isDone(get('xp-100'), snap({}, 99))).toBe(false);
    expect(isDone(get('xp-100'), snap({}, 100))).toBe(true);
    expect(isDone(get('yuksek-puan'), snap({ bestInterview: 84 }))).toBe(false);
    expect(isDone(get('yuksek-puan'), snap({ bestInterview: 85 }))).toBe(true);
    expect(isDone(get('ilk-adim'), snap({ quizzes: 1 }))).toBe(true);
    expect(isDone(get('erken-kus'), snap({ earlyBird: true }))).toBe(true);
    expect(isDone(get('gece-kusu'), snap({ nightOwl: true }))).toBe(true);
  });

  it('"uzman" requires passing every unit of one track', () => {
    const t = professions[0].tracks[0];
    const best: Record<string, number> = {};
    t.units.slice(0, -1).forEach((u) => (best[u.id] = PASS_SCORE));
    expect(isDone(get('uzman'), snap({}, 0, best))).toBe(false);
    best[t.units[t.units.length - 1].id] = PASS_SCORE - 1;
    expect(isDone(get('uzman'), snap({}, 0, best))).toBe(false);
    best[t.units[t.units.length - 1].id] = PASS_SCORE;
    expect(isDone(get('uzman'), snap({}, 0, best))).toBe(true);
  });

  it('explorer counts distinct professions and tracks', () => {
    expect(isDone(get('kasif'), snap({ professions: ['a', 'b'] }))).toBe(false);
    expect(isDone(get('kasif'), snap({ professions: ['a', 'b', 'c'] }))).toBe(true);
    expect(isDone(get('cok-yonlu'), snap({ tracks: ['1', '2', '3', '4', '5'] }))).toBe(true);
  });
});
