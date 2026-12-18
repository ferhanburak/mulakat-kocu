import {
  BadRequest,
  LIMITS,
  Unavailable,
  checkItems,
  gradeItems,
  readTurn,
  validate,
  validateTurn,
  cleanFollowUp,
  type GradeItem,
} from '../../../supabase/functions/_shared/grading';

const item: GradeItem = { question: 'Soru?', keyPoints: ['A', 'B', 'C'], example: 'Örnek', answer: 'Cevap' };
const ok = (results: unknown) => ({ results });
const reply = (status: number, body: unknown) =>
  Promise.resolve(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }));

describe('checkItems', () => {
  it('accepts a normal interview', () => {
    expect(checkItems({ items: [item, item] })).toEqual([item, item]);
  });

  it.each([
    ['no items', {}],
    ['empty list', { items: [] }],
    ['too many items', { items: Array(LIMITS.items + 1).fill(item) }],
    ['no key points', { items: [{ ...item, keyPoints: [] }] }],
    ['long answer', { items: [{ ...item, answer: 'x'.repeat(LIMITS.answer + 1) }] }],
    ['non-text answer', { items: [{ ...item, answer: 5 }] }],
  ])('rejects %s', (_, body) => {
    expect(() => checkItems(body)).toThrow(BadRequest);
  });
});

describe('validate', () => {
  it('keeps unique, sorted point numbers and drops the reason when nothing is wrong', () => {
    expect(validate(ok([{ id: 'item1', covered: [3, 1, 1], wrong_claim: false, reason: 'x' }]), [item])).toEqual([
      { covered: [1, 3], wrongClaim: false, reason: '' },
    ]);
  });

  it.each([
    ['a missing result', ok([])],
    ['an unknown point', ok([{ id: 'item1', covered: [4], wrong_claim: false, reason: '' }])],
    ['a wrong id', ok([{ id: 'item2', covered: [], wrong_claim: false, reason: '' }])],
    ['no wrong_claim', ok([{ id: 'item1', covered: [] }])],
  ])('throws on %s', (_, json) => {
    expect(() => validate(json, [item])).toThrow();
  });
});

describe('gradeItems', () => {
  const env = { cloudflareAccountId: 'acc', cloudflareToken: 'cf-secret', geminiKey: 'gm-secret' };
  const graded = { id: 'item1', covered: [2], wrong_claim: true, reason: 'Yanlış.' };
  const cloudflare = (content: string) => ({ success: true, result: { choices: [{ message: { content } }] } });

  it('uses Cloudflare first, with the measured settings', async () => {
    const fetchMock = jest.fn(() => reply(200, cloudflare(`<think>…</think>${JSON.stringify(ok([graded]))}`)));
    const res = await gradeItems([item], env, fetchMock as unknown as typeof fetch);
    expect(res).toEqual({ provider: 'cloudflare', grades: [{ covered: [2], wrongClaim: true, reason: 'Yanlış.' }] });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.cloudflare.com/client/v4/accounts/acc/ai/run/@cf/openai/gpt-oss-20b');
    expect(init.redirect).toBe('error');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer cf-secret');
    const body = JSON.parse(init.body as string);
    expect(body.reasoning_effort).toBe('low');
    expect(body.messages[0].content).toContain('"candidate_answer":"Cevap"');
  });

  it('moves on to Gemini when Cloudflare is out of quota, without retrying it', async () => {
    const fetchMock = jest.fn((url: string) =>
      url.includes('cloudflare')
        ? reply(429, { success: false, errors: [{ code: 4006, message: 'daily free allocation' }] })
        : reply(200, { output_text: JSON.stringify(ok([graded])) }),
    );
    const res = await gradeItems([item], env, fetchMock as unknown as typeof fetch);
    expect(res.provider).toBe('gemini');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const init = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect((init[1].headers as Record<string, string>)['x-goog-api-key']).toBe('gm-secret');
  });

  it('asks again once when the answer is unusable', async () => {
    const fetchMock = jest
      .fn()
      .mockImplementationOnce(() => reply(200, cloudflare('sorry')))
      .mockImplementationOnce(() => reply(200, cloudflare(JSON.stringify(ok([graded])))));
    const res = await gradeItems([item], env, fetchMock as unknown as typeof fetch);
    expect(res.provider).toBe('cloudflare');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('skips providers without a key and fails when none can grade', async () => {
    const fetchMock = jest.fn(() => reply(503, 'down'));
    await expect(gradeItems([item], { geminiKey: 'gm-secret' }, fetchMock as unknown as typeof fetch)).rejects.toThrow(Unavailable);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await expect(gradeItems([item], {}, fetchMock as unknown as typeof fetch)).rejects.toThrow('no provider configured');
  });

  it('never puts a key in its error', async () => {
    const fetchMock = jest.fn(() => reply(401, 'unauthorized'));
    const err = await gradeItems([item], env, fetchMock as unknown as typeof fetch).catch((e: Error) => e);
    expect(String((err as Error).message)).not.toMatch(/cf-secret|gm-secret/);
  });
});

describe('readTurn', () => {
  const env = { cloudflareAccountId: 'acc', cloudflareToken: 'cf-secret' };
  const turn = { covered: [1], wrong_claim: false, reason: '', gives_result: true, gives_reasoning: false, concrete: true };
  const cf = (v: unknown) => ({ success: true, result: { choices: [{ message: { content: JSON.stringify(v) } }] } });

  it('returns the signals, asking only once', async () => {
    const fetchMock = jest.fn(() => reply(200, cf(turn)));
    const res = await readTurn(item, env, fetchMock as unknown as typeof fetch);
    expect(res.turn).toEqual({ covered: [1], wrongClaim: false, reason: '', givesResult: true, givesReasoning: false, concrete: true, followUp: '' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.messages[0].content).toContain('gives_result');
  });

  it('gives up after one unusable answer, so the app can use its rules', async () => {
    const fetchMock = jest.fn(() => reply(200, cf({ covered: [1] })));
    await expect(readTurn(item, env, fetchMock as unknown as typeof fetch)).rejects.toThrow(Unavailable);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects a missing signal', () => {
    expect(() => validateTurn({ ...turn, concrete: 'yes' }, item)).toThrow('bad concrete');
  });

  it('passes on the follow-up question, built on the answer', async () => {
    const followUp = 'Müşteriyle konuştuğunu söyledin; bunun sonucunda ne değişti?';
    const fetchMock = jest.fn(() => reply(200, cf({ ...turn, follow_up: followUp })));
    const res = await readTurn(item, env, fetchMock as unknown as typeof fetch);
    expect(res.turn.followUp).toBe(followUp);
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.messages[0].content).toContain('follow_up');
  });

  it('keeps the signals when the follow-up is missing or unusable, so the app uses its own wording', () => {
    expect(validateTurn(turn, item).followUp).toBe('');
    expect(validateTurn({ ...turn, follow_up: 42 }, item).followUp).toBe('');
  });
});

describe('cleanFollowUp', () => {
  it('keeps one tidy question', () => {
    expect(cleanFollowUp('  "Peki   bunu neden seçtin?"  ')).toBe('Peki bunu neden seçtin?');
  });

  it.each([['not a question', 'Güzel bir cevap.'], ['too short', 'Neden?'], ['too long', `${'çok '.repeat(80)}uzun?`], ['empty', '']])(
    'drops %s',
    (_, v) => expect(cleanFollowUp(v)).toBe(''),
  );
});
