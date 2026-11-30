import { findQuestion } from '@/data/professions';
import type { AnswerFeedback } from './evaluator';

/**
 * The self-check under each answer. The evaluator's reading of the key points is only a
 * first guess (it matches words), so the user can correct it against the example answer.
 * Corrections are kept with the answer but never change its score, XP, badges or the
 * mistake notebook.
 */

/** Which saved answer a correction belongs to. */
export type CheckTarget = 'daily' | { reportId: string; questionId: string };

export type CheckPoint = {
  label: string;
  /** The evaluator found it in the answer. */
  found: boolean;
  /** Whether it counts as said, after the user's correction. */
  said: boolean;
};

/** The answer's key points. The order doesn't depend on corrections, so rows stay put when tapped. */
export function checkPoints(a: AnswerFeedback): CheckPoint[] {
  const point = (label: string, found: boolean): CheckPoint => ({ label, found, said: a.checks?.[label] ?? found });
  return [...a.covered.map((l) => point(l, true)), ...a.missing.map((l) => point(l, false))];
}

/** Marks a key point as said or not. Going back to what the evaluator found removes the correction. */
export function withCheck(a: AnswerFeedback, label: string, said: boolean): AnswerFeedback {
  const { [label]: _, ...rest } = a.checks ?? {};
  const checks = said === a.covered.includes(label) ? rest : { ...rest, [label]: said };
  const { checks: _old, ...plain } = a;
  return Object.keys(checks).length > 0 ? { ...plain, checks } : plain;
}

/** What people often get wrong on this question, as correct statements. Empty if the report is in the other language. */
export function commonMixUps(a: AnswerFeedback): string[] {
  const q = findQuestion(a.questionId)?.question;
  return q?.text === a.question ? (q.traps ?? []).map((tr) => tr.label) : [];
}
