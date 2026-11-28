import { allUnits, professions } from '@/data/professions';
import { sessionQuestions } from '@/lib/interview';
import { setLang, tt, pick, locale, upper, getLang } from '@/lib/i18n';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const units = professions.flatMap((p) => allUnits(p));
const ids = ['ik', 'uzman', 'yonetici'] as const;

describe('MLK-MOB-016 interview question selection', () => {
  it('unknown unit gives no questions', () => {
    expect(sessionQuestions('nope', 'ik')).toEqual([]);
  });

  it('every unit and character yields a non-empty list with no duplicate texts, deterministically', () => {
    for (const u of units)
      for (const who of ids) {
        const a = sessionQuestions(u.id, who);
        expect(a.length).toBeGreaterThan(0);
        expect(new Set(a.map((q) => q.text)).size).toBe(a.length);
        expect(sessionQuestions(u.id, who).map((q) => q.id)).toEqual(a.map((q) => q.id));
      }
  });

  it("every character includes the unit's own non-shared questions", () => {
    const u = units[0];
    for (const who of ids) {
      const texts = sessionQuestions(u.id, who).map((q) => q.text);
      expect(texts).toContain(u.questions[0].text);
    }
  });
});

describe('MLK-MOB-017 language helpers', () => {
  afterAll(() => setLang('tr'));

  it('setLang switches tt, pick, locale and getLang', () => {
    setLang('en');
    expect(getLang()).toBe('en');
    expect(tt('a', 'b')).toBe('b');
    expect(pick({ tr: 'x', en: 'y' })).toBe('y');
    expect(locale()).toBe('en-US');
    setLang('tr');
    expect(tt('a', 'b')).toBe('a');
    expect(locale()).toBe('tr-TR');
  });

  it('upper uses Turkish dotted/dotless i rules', () => {
    expect(upper('iıİI', 'tr')).toBe('İIİI');
    expect(upper('i', 'en')).toBe('I');
  });
});
