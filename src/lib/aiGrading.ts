import { FunctionsHttpError } from '@supabase/supabase-js';
import { findQuestion, type Question } from '@/data/professions';
import type { AiReview, AnswerFeedback, CategoryKey, Report } from './evaluator';
import type { TurnSignals } from './reactions';
import { supabase } from './supabase';

/**
 * AI grading of a finished interview, on top of the rules. The report opens at once with the
 * rules' scores; when the AI answers (a few seconds later), its reading of the key points and
 * wrong claims replaces the rules' content (içerik) score. XP isn't changed.
 *
 * The answers go to the grade-answers Edge Function, which calls Cloudflare Workers AI (or
 * Gemini). Only for signed-in users who agreed to it (Progress.aiGrading).
 */

export type AiResult = { status: 'done'; reviews: Record<string, AiReview> } | { status: 'limit' | 'unavailable' };

/** Must match LIMITS in supabase/functions/_shared/grading.ts. */
const MAX_ANSWER = 4000;
const MAX_EXAMPLE = 2500;

/** The question's key points, or null when it's gone or the report is in the other language. */
function keyPointsOf(a: AnswerFeedback): string[] | null {
  const q = findQuestion(a.questionId)?.question;
  if (!q || q.text !== a.question || q.concepts.length === 0) return null;
  return q.concepts.map((c) => c.label);
}

export async function requestAiGrades(r: Report): Promise<AiResult> {
  const targets = r.answers.flatMap((a) => {
    const points = keyPointsOf(a);
    return points && a.answer.trim() ? [{ a, points }] : [];
  });
  if (targets.length === 0) return { status: 'unavailable' };
  try {
    const { data, error } = await supabase.functions.invoke('grade-answers', {
      body: {
        items: targets.map(({ a, points }) => ({
          question: a.question,
          keyPoints: points,
          example: a.ideal.slice(0, MAX_EXAMPLE),
          answer: a.answer.slice(0, MAX_ANSWER),
        })),
      },
    });
    if (error) return { status: error instanceof FunctionsHttpError && error.context?.status === 429 ? 'limit' : 'unavailable' };
    const grades = (data as { grades?: unknown })?.grades;
    if (!Array.isArray(grades) || grades.length !== targets.length) return { status: 'unavailable' };
    const reviews: Record<string, AiReview> = {};
    targets.forEach(({ a, points }, i) => {
      const g = grades[i] as { covered?: unknown; wrongClaim?: unknown; reason?: unknown };
      const nums = Array.isArray(g?.covered) ? g.covered.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= points.length) : [];
      reviews[a.questionId] = {
        covered: points.filter((_, k) => nums.includes(k + 1)),
        wrongClaim: g?.wrongClaim === true,
        reason: g?.wrongClaim === true && typeof g.reason === 'string' ? g.reason : '',
      };
    });
    return { status: 'done', reviews };
  } catch {
    return { status: 'unavailable' };
  }
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** The AI's content (içerik) score for an answer, 0..100, by the same formula as the rules. */
export function aiContentScore(a: AnswerFeedback, ai: AiReview): number {
  const total = Math.max(1, a.covered.length + a.missing.length);
  return clamp(Math.max(0, ai.covered.length / total - (ai.wrongClaim ? 0.5 : 0)) * 100);
}

/** The report with the AI's result: reviews on the answers and content scores replaced (weight 0.45, as in the rules). */
export function withAiResult(r: Report, res: AiResult): Report {
  if (res.status !== 'done') return { ...r, aiStatus: res.status };
  const answers = r.answers.map((a) => {
    const ai = res.reviews[a.questionId];
    if (!ai || a.contentScore === undefined) return a;
    return { ...a, ai, score: clamp(a.score + 0.45 * (aiContentScore(a, ai) - a.contentScore)) };
  });
  const n = Math.max(1, answers.length);
  const content = (a: AnswerFeedback) => (a.ai ? aiContentScore(a, a.ai) : (a.contentScore ?? r.categories.icerik));
  const categories: Record<CategoryKey, number> = { ...r.categories, icerik: clamp(answers.reduce((s, a) => s + content(a), 0) / n) };
  return { ...r, answers, categories, overall: clamp(answers.reduce((s, a) => s + a.score, 0) / n), aiStatus: 'done' };
}

/** Longest AI follow-up the interviewer says (matches MAX_FOLLOW_UP in supabase/functions/_shared/grading.ts). */
const MAX_PROBE = 220;

/** How long the interviewer waits for the AI before falling back to the rules. */
export const TURN_TIMEOUT_MS = 6000;

/**
 * The AI's reading of one answer during the interview, or 'limit' when today's allowance is
 * used up, or null when it didn't answer in time (the caller then uses the rules).
 */
export async function readTurnWithAi(q: Question, answer: string): Promise<TurnSignals | 'limit' | null> {
  const points = q.concepts.map((c) => c.label);
  if (points.length === 0) return null;
  const call = supabase.functions
    .invoke('grade-answers', {
      body: { turn: { question: q.text, keyPoints: points, example: q.ideal.slice(0, MAX_EXAMPLE), answer: answer.slice(0, MAX_ANSWER) } },
    })
    .then(({ data, error }): TurnSignals | 'limit' | null => {
      if (error) return error instanceof FunctionsHttpError && error.context?.status === 429 ? 'limit' : null;
      const t = (data as { turn?: Record<string, unknown> })?.turn;
      if (!t || !Array.isArray(t.covered) || typeof t.wrongClaim !== 'boolean') return null;
      const nums = t.covered.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= points.length);
      const covered = points.filter((_, k) => nums.includes(k + 1));
      return {
        content: Math.max(0, covered.length / points.length - (t.wrongClaim ? 0.5 : 0)),
        covered,
        missing: points.filter((p) => !covered.includes(p)),
        wrongClaim: t.wrongClaim,
        result: t.givesResult === true,
        reasoned: t.givesReasoning === true,
        concrete: t.concrete === true,
        words: answer.trim().split(/\s+/).filter(Boolean).length,
        fromAi: true,
        probe: typeof t.followUp === 'string' && t.followUp.trim() ? t.followUp.trim().slice(0, MAX_PROBE) : undefined,
      };
    })
    .catch(() => null);
  const late = new Promise<null>((done) => setTimeout(() => done(null), TURN_TIMEOUT_MS));
  return Promise.race([call, late]);
}
