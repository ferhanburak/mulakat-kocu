import { findUnit, professions } from '@/data/professions';
import { evaluateSession, type AnswerFeedback, type Report } from '@/lib/evaluator';
import { setLang } from '@/lib/i18n';
import { checkPoints, commonMixUps, withCheck } from '@/lib/selfCheck';
import { applyCheck, type DailyResult } from '@/lib/store';

jest.mock('@react-native-async-storage/async-storage', () =>
  // jest.mock factories run before imports, so the mock has to be required here.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/lib/supabase', () => ({ supabase: { auth: {}, from: jest.fn(), rpc: jest.fn() } }));
jest.mock('expo-linking', () => ({ createURL: (p: string) => p }));
jest.mock('expo-web-browser', () => ({}));
jest.mock('@/lib/reminders', () => ({ scheduleReminders: jest.fn(), cancelReminders: jest.fn() }));

const answer: AnswerFeedback = {
  questionId: 'q1',
  question: 'Soru',
  answer: 'Cevap',
  score: 50,
  covered: ['A'],
  missing: ['B', 'C'],
  tip: '',
  ideal: '',
};
const said = (a: AnswerFeedback) => checkPoints(a).filter((p) => p.said).map((p) => p.label);

describe('MLK-MOB-004 self-check', () => {
  it('starts from what the evaluator found', () => {
    expect(checkPoints(answer)).toEqual([
      { label: 'A', found: true, said: true },
      { label: 'B', found: false, said: false },
      { label: 'C', found: false, said: false },
    ]);
  });

  it('lets the user correct points both ways without moving them', () => {
    const fixed = withCheck(withCheck(answer, 'B', true), 'A', false);
    expect(said(fixed)).toEqual(['B']);
    expect(checkPoints(fixed).map((p) => p.label)).toEqual(['A', 'B', 'C']);
  });

  it('forgets a correction that is undone', () => {
    expect(withCheck(withCheck(answer, 'B', true), 'B', false)).toEqual(answer);
  });

  it('changes only the checks: not the score, the points found or the original object', () => {
    const before = JSON.stringify(answer);
    const { checks, ...rest } = withCheck(answer, 'B', true);
    expect(checks).toEqual({ B: true });
    expect(rest).toEqual(answer);
    expect(JSON.stringify(answer)).toBe(before);
  });
});

describe('MLK-MOB-014 saving self-checks', () => {
  const report = (id: string) => ({ id, overall: 50, xp: 20, answers: [answer, { ...answer, questionId: 'q2' }] }) as unknown as Report;
  const daily: DailyResult = { day: '2026-1-1', questionId: 'q1', feedback: answer, overall: 50, xp: 25 };
  const state = { xp: 100, mistakes: { q1: { misses: 1, concepts: ['B'], at: '' } }, reports: [report('r1'), report('r2')], daily };

  it('updates one answer of one report and nothing else', () => {
    const next = applyCheck(state, { reportId: 'r2', questionId: 'q1' }, 'B', true);
    expect(next.reports[1].answers[0].checks).toEqual({ B: true });
    expect(next.reports[1].answers[1]).toEqual(state.reports[1].answers[1]);
    expect(next.reports[0]).toEqual(state.reports[0]);
    const { reports: _a, ...rest } = next;
    const { reports: _b, ...was } = state;
    expect(rest).toEqual(was);
    expect({ ...next.reports[1], answers: null }).toEqual({ ...state.reports[1], answers: null });
  });

  it('updates the daily answer, and does nothing without one', () => {
    const next = applyCheck(state, 'daily', 'B', true);
    expect(next.daily?.feedback.checks).toEqual({ B: true });
    expect({ ...next, daily: null }).toEqual({ ...state, daily: null });
    const none = { ...state, daily: null };
    expect(applyCheck(none, 'daily', 'B', true)).toBe(none);
  });
});

describe('MLK-MOB-004 common mistakes', () => {
  afterEach(() => setLang('tr'));

  it("says what's right, in the tip and in the list", async () => {
    setLang('tr');
    const { unit, profession } = findUnit('backend-1')!;
    const text = 'GET veri oluşturur, POST ise veriyi okur.';
    const report = await evaluateSession(profession.id, unit.id, [{ question: unit.questions[0], answer: text }]);
    expect(report.answers[0].tip).toBe('Cevabında bir yanlış olabilir. Doğrusu: GET veri oluşturmaz.');
    expect(commonMixUps(report.answers[0])).toContain('GET veri oluşturmaz');
  });

  it('shows none for a report written in the other language', async () => {
    setLang('tr');
    const { unit, profession } = findUnit('backend-1')!;
    const report = await evaluateSession(profession.id, unit.id, [{ question: unit.questions[0], answer: 'GET okur.' }]);
    setLang('en');
    expect(commonMixUps(report.answers[0])).toEqual([]);
  });

  it('never words a label as the mistake itself', () => {
    setLang('tr');
    const labels = professions.flatMap((p) => p.tracks.flatMap((t) => t.units.flatMap((u) => u.questions.flatMap((q) => q.traps ?? [])))).map((tr) => tr.label);
    const wrong = labels.filter((l) => /(sanılıyor|karıştırılıyor|sanmak|saymak|karıştırma|inkâr|atlamak|olduğu|ll?iği|ılıyor|iliyor)$/.test(l));
    expect([...new Set(wrong)]).toEqual([]);
  });
});
