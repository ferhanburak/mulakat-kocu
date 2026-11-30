import { professions, type Question } from '@/data/professions';
import { answerSignals, mentions } from '@/lib/evaluator';
import { setLang } from '@/lib/i18n';

jest.mock('@react-native-async-storage/async-storage', () =>
  // jest.mock factories run before imports, so the mock has to be required here.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('MLK-MOB-004 stem matching', () => {
  it.each([
    ['şikâyet aldık', 'şikayet'],
    ['sikayet yerine şikayet yazdım', 'şikâyet'],
    ['Kâr marjına bakarım', 'kar'],
    ['Süreci her gün izliyoruz', 'izle'],
    ['Haftayı baştan planlıyorum', 'planla'],
    ['Yöneticimin iznini alırım', 'izin'],
    ['Fikrini sorarım', 'fikir'],
    ['Stoğu azaltırım', 'stok'],
    ['Eşiği aşınca uyarı gelir', 'eşik'],
    ['Veriyi önbelleğe alırım', 'önbellek'],
    ['Ağı izlerim', 'ağ'],
    ["CI'da testler koşar", 'ci'],
    ['IPden engellerim', 'ip'],
  ])('finds the point: %s (%s)', (text, stem) => {
    expect(mentions(text, [stem], 'tr')).toBe(true);
  });

  it.each([
    ['Cihazı değiştiririm', 'ci'],
    ['Ama amacım farklı', 'am'],
    ['Ağır bir iş', 'ağ'],
    ['Ekip ile konuşurum', 'ek'],
    ['Stokastik bir model', 'stoğ'],
  ])('does not match another word: %s (%s)', (text, stem) => {
    expect(mentions(text, [stem], 'tr')).toBe(false);
  });

  it('keeps very short English stems to whole words', () => {
    expect(mentions('We run CI on every push', ['ci'], 'en')).toBe(true);
    expect(mentions('All of our APIs and UIs', ['ui'], 'en')).toBe(true);
    expect(mentions('The city council', ['ci'], 'en')).toBe(false);
  });
});

describe('MLK-MOB-004 wrong claims', () => {
  const question = (patterns: string[]): Question => ({
    id: 'x',
    kind: 'teknik',
    text: 'Soru',
    concepts: [{ label: 'Durum', stems: ['durum'] }],
    traps: [{ label: 'Yanlış', patterns }],
    ideal: '',
  });
  const mistakes = (text: string, ...patterns: string[]) => answerSignals(question(patterns), text, 'tr').mistakes;

  it('catches a claim, with either kind of apostrophe', () => {
    expect(mistakes("Her şeyi Redux'a koyarım", "her şeyi redux'a")).toEqual(['Yanlış']);
    expect(mistakes('Her şeyi Redux’a koyarım', "her şeyi redux'a")).toEqual(['Yanlış']);
  });

  it('ignores a claim that the same clause rejects', () => {
    expect(mistakes('Her şeyi global store’a koymaktan kaçınırım', 'her şeyi global')).toEqual([]);
    expect(mistakes('Mikroservis her zaman iyidir demek yanlış olur', 'mikroservis her zaman')).toEqual([]);
  });

  it('still catches it when only another clause or another claim is rejected', () => {
    expect(mistakes('Her şeyi global tutarım, yerel state doğru değil', 'her şeyi global')).toEqual(['Yanlış']);
    expect(mistakes('Her şeyi global tutmak yanlış denir. Ben her şeyi global tutarım', 'her şeyi global')).toEqual(['Yanlış']);
  });
});

describe.each(['tr', 'en'] as const)('MLK-MOB-004 every question (%s)', (appLang) => {
  const all: { q: Question; lang: 'tr' | 'en' }[] = [];
  beforeAll(() => {
    setLang(appLang);
    for (const p of professions)
      for (const t of p.tracks) for (const u of t.units) for (const q of u.questions) all.push({ q, lang: t.lang ?? appLang });
  });
  afterAll(() => setLang('tr'));

  it('gives less than half the content score for repeating the question', () => {
    const rewarded = all.filter(({ q, lang }) => answerSignals(q, q.text, lang).content >= 0.5).map(({ q }) => q.text);
    expect([...new Set(rewarded)]).toEqual([]);
  });

  it('never finds a wrong claim in its own example answer', () => {
    const flagged = all.flatMap(({ q, lang }) => answerSignals(q, q.ideal, lang).mistakes.map((m) => `${q.text} | ${m}`));
    expect([...new Set(flagged)]).toEqual([]);
  });

  it('rates its own example answer as good', () => {
    const low = all.filter(({ q, lang }) => answerSignals(q, q.ideal, lang).content < 0.75).map(({ q }) => q.text);
    expect([...new Set(low)]).toEqual([]);
  });
});
