import { FunctionsHttpError } from '@supabase/supabase-js';
import { findUnit } from '@/data/professions';
import { TURN_TIMEOUT_MS, aiContentScore, readTurnWithAi, requestAiGrades, withAiResult } from '@/lib/aiGrading';
import { evaluateSession, type AnswerFeedback, type Report } from '@/lib/evaluator';
import { checkPoints, withCheck } from '@/lib/selfCheck';
import { withAiReport } from '@/lib/store';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const mockInvoke = jest.fn();
jest.mock('@/lib/supabase', () => ({ supabase: { auth: {}, from: jest.fn(), rpc: jest.fn(), functions: { invoke: (...a: unknown[]) => mockInvoke(...a) } } }));
jest.mock('expo-linking', () => ({ createURL: (p: string) => p }));
jest.mock('expo-web-browser', () => ({}));
jest.mock('@/lib/reminders', () => ({ scheduleReminders: jest.fn(), cancelReminders: jest.fn() }));

const answer = (over: Partial<AnswerFeedback> = {}): AnswerFeedback => ({
  questionId: 'q1',
  question: 'Soru',
  answer: 'Cevap',
  score: 50,
  covered: ['A'],
  missing: ['B', 'C', 'D'],
  tip: '',
  ideal: '',
  contentScore: 25,
  ...over,
});
const report = (answers: AnswerFeedback[]): Report => ({
  id: 'r1',
  unitId: 'u1',
  professionId: 'p1',
  createdAt: new Date().toISOString(),
  overall: 50,
  categories: { icerik: 25, yapi: 60, netlik: 60, somutluk: 60 },
  strengths: [],
  weaknesses: [],
  nextFocus: '',
  answers,
  xp: 20,
});

describe('withAiResult', () => {
  it('replaces the content part of the score (weight 0.45) and keeps XP', () => {
    const r = withAiResult(report([answer()]), { status: 'done', reviews: { q1: { covered: ['A', 'B', 'C', 'D'], wrongClaim: false, reason: '' } } });
    // content 25 -> 100: 50 + 0.45 * 75
    expect(r.answers[0].score).toBe(84);
    expect(r.overall).toBe(84);
    expect(r.categories.icerik).toBe(100);
    expect(r.xp).toBe(20);
    expect(r.aiStatus).toBe('done');
  });

  it('takes half the points off for a wrong claim', () => {
    expect(aiContentScore(answer(), { covered: ['A', 'B', 'C'], wrongClaim: true, reason: 'x' })).toBe(25);
    expect(aiContentScore(answer(), { covered: ['A'], wrongClaim: true, reason: 'x' })).toBe(0);
  });

  it('leaves answers it has no review for, and records failures', () => {
    const r = withAiResult(report([answer(), answer({ questionId: 'q2', contentScore: undefined })]), {
      status: 'done',
      reviews: { q2: { covered: [], wrongClaim: false, reason: '' } },
    });
    expect(r.answers.map((a) => a.score)).toEqual([50, 50]);
    expect(withAiResult(report([answer()]), { status: 'limit' }).aiStatus).toBe('limit');
  });
});

describe('withAiReport', () => {
  const base = { reports: [report([answer()])], bestByUnit: { u1: 70 }, stats: { bestInterview: 70 } as never };

  it('raises the unit best but never lowers it, and applies only once', () => {
    const up = withAiReport(base, 'r1', { status: 'done', reviews: { q1: { covered: ['A', 'B', 'C', 'D'], wrongClaim: false, reason: '' } } });
    expect(up.bestByUnit.u1).toBe(84);
    const again = withAiReport(up, 'r1', { status: 'done', reviews: { q1: { covered: [], wrongClaim: false, reason: '' } } });
    expect(again).toBe(up);
    const down = withAiReport(base, 'r1', { status: 'done', reviews: { q1: { covered: [], wrongClaim: true, reason: '' } } });
    expect(down.bestByUnit.u1).toBe(70);
  });
});

describe('self-check with an AI review', () => {
  it('marks what the AI found, and corrections are kept against it', () => {
    const a = answer({ ai: { covered: ['B'], wrongClaim: false, reason: '' } });
    expect(checkPoints(a).map((p) => [p.label, p.found])).toEqual([
      ['B', true],
      ['A', false],
      ['C', false],
      ['D', false],
    ]);
    expect(withCheck(a, 'B', true).checks).toBeUndefined();
    expect(withCheck(a, 'A', true).checks).toEqual({ A: true });
  });
});

describe('requestAiGrades', () => {
  const unit = findUnit('backend-1')!;

  async function realReport() {
    const f = unit;
    const qs = f.unit.questions.slice(0, 2);
    return evaluateSession(f.profession.id, f.unit.id, qs.map((q) => ({ question: q, answer: 'Bir cevap yazdım.' })));
  }

  beforeEach(() => mockInvoke.mockReset());

  it('sends key points and maps the numbers back to labels', async () => {
    const r = await realReport();
    mockInvoke.mockResolvedValue({ data: { provider: 'cloudflare', grades: r.answers.map(() => ({ covered: [1, 99], wrongClaim: false, reason: 'yok' })) }, error: null });
    const res = await requestAiGrades(r);
    const [name, opts] = mockInvoke.mock.calls[0];
    expect(name).toBe('grade-answers');
    expect(opts.body.items[0].answer).toBe('Bir cevap yazdım.');
    expect(opts.body.items[0].keyPoints.length).toBe(r.answers[0].covered.length + r.answers[0].missing.length);
    expect(res.status).toBe('done');
    if (res.status === 'done') {
      const first = res.reviews[r.answers[0].questionId];
      expect(first.covered).toEqual([opts.body.items[0].keyPoints[0]]);
      expect(first.reason).toBe('');
    }
  });

  it('tells the daily limit apart from other failures', async () => {
    const r = await realReport();
    mockInvoke.mockResolvedValue({ data: null, error: new FunctionsHttpError(new Response('{}', { status: 429 })) });
    expect((await requestAiGrades(r)).status).toBe('limit');
    mockInvoke.mockResolvedValue({ data: null, error: new FunctionsHttpError(new Response('{}', { status: 503 })) });
    expect((await requestAiGrades(r)).status).toBe('unavailable');
    mockInvoke.mockRejectedValue(new Error('offline'));
    expect((await requestAiGrades(r)).status).toBe('unavailable');
  });
});

describe('readTurnWithAi', () => {
  const q = () => findUnit('backend-1')!.unit.questions[0];
  beforeEach(() => mockInvoke.mockReset());
  afterEach(() => jest.useRealTimers());

  it('maps the AI reading to the interviewer signals', async () => {
    mockInvoke.mockResolvedValue({ data: { provider: 'cloudflare', turn: { covered: [1, 9], wrongClaim: false, reason: '', givesResult: true, givesReasoning: true, concrete: false } }, error: null });
    const read = await readTurnWithAi(q(), 'iki kelime daha');
    const points = q().concepts.map((c) => c.label);
    expect(read).toEqual({
      content: 1 / points.length,
      covered: [points[0]],
      missing: points.slice(1),
      wrongClaim: false,
      result: true,
      reasoned: true,
      concrete: false,
      words: 3,
      fromAi: true,
    });
    expect(mockInvoke.mock.calls[0][1].body.turn.keyPoints).toEqual(points);
  });

  it('passes on the AI follow-up question', async () => {
    const followUp = 'Önbellekten bahsettin; hangi veriyi önbelleğe aldın?';
    mockInvoke.mockResolvedValue({ data: { turn: { covered: [], wrongClaim: false, reason: '', givesResult: false, givesReasoning: false, concrete: false, followUp } }, error: null });
    expect(await readTurnWithAi(q(), 'cevap')).toMatchObject({ probe: followUp });
    mockInvoke.mockResolvedValue({ data: { turn: { covered: [], wrongClaim: false, reason: '', givesResult: false, givesReasoning: false, concrete: false, followUp: '' } }, error: null });
    expect((await readTurnWithAi(q(), 'cevap')) as { probe?: string }).not.toHaveProperty('probe', expect.anything());
  });

  it('gives up after the timeout, so the rules answer instead', async () => {
    jest.useFakeTimers();
    mockInvoke.mockReturnValue(new Promise(() => {}));
    const pending = readTurnWithAi(q(), 'cevap');
    jest.advanceTimersByTime(TURN_TIMEOUT_MS);
    await expect(pending).resolves.toBeNull();
  });

  it('reports the daily limit and treats other errors as no reading', async () => {
    mockInvoke.mockResolvedValue({ data: null, error: new FunctionsHttpError(new Response('{}', { status: 429 })) });
    expect(await readTurnWithAi(q(), 'cevap')).toBe('limit');
    mockInvoke.mockResolvedValue({ data: { turn: { covered: 'x' } }, error: null });
    expect(await readTurnWithAi(q(), 'cevap')).toBeNull();
  });
});
