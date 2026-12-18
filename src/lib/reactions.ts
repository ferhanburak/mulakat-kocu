import { lineFor, type Interviewer, type InterviewerId } from '@/data/interviewers';
import type { Question } from '@/data/professions';
import { answerSignals } from './evaluator';
import type { Lang } from './i18n';

/**
 * The interviewer's live reactions, based on a quick read of each answer: which key points it
 * covered, whether it is right, and whether it gives a result, reasons and specifics. The read
 * comes from the AI when it answers in time (aiTurn.ts), otherwise from the rules below.
 */

export type TurnSignals = {
  /** Share of key points covered, 0..1, minus a penalty for a wrong claim. */
  content: number;
  covered: string[];
  missing: string[];
  wrongClaim: boolean;
  /** Says how things turned out. */
  result: boolean;
  /** Explains why. */
  reasoned: boolean;
  /** Gives an example, a number or other specifics. */
  concrete: boolean;
  words: number;
  /** Read by the AI (otherwise by the rules, which miss points said in other words). */
  fromAi?: boolean;
  /** The AI's follow-up question, built on this answer. Used instead of the character's set wording. */
  probe?: string;
};

/** The rules' reading of an answer. */
export function ruleSignals(q: Question, answer: string, lang: Lang): TurnSignals {
  const s = answerSignals(q, answer, lang);
  return {
    content: s.content,
    covered: s.covered,
    missing: s.missing,
    wrongClaim: s.mistakes.length > 0,
    result: s.result,
    reasoned: REASONING[lang].test(answer.toLocaleLowerCase(lang === 'en' ? 'en-US' : 'tr-TR')),
    concrete: s.concrete,
    words: s.words,
  };
}

const fill = (template: string, point: string) => template.replace('{x}', point);

/** What the interviewer says after an answer, as lines spoken one after another. */
export function reactionTo(i: Interviewer, q: Question, answer: string, lang: Lang, seed: number, read?: TurnSignals): string[] {
  const s = read ?? ruleSignals(q, answer, lang);
  // Judged mostly on content: how many of the key points the answer covered.
  const hit = s.content;
  if (hit >= 0.75 && s.words >= 25) {
    const line = lineFor(i.ackGood[lang], seed);
    const point = s.covered.length ? s.covered[seed % s.covered.length] : undefined;
    return point ? [line, fill(i.praise[lang], point)] : [line];
  }
  if (hit < 0.34 || s.words < 12 || s.wrongClaim) return [lineFor(i.ackWeak[lang], seed)];
  return [lineFor(i.ack[lang], seed)];
}

const REASONING: Record<Lang, RegExp> = {
  tr: /çünkü|cunku|yüzden|yuzden|nedeni|nedenle|sebeb|sebep|amacıyla|amaciyla|için|icin|böylece|boylece|dolayı|dolayi|ötürü|oturu|sayesinde|maksat|amaç|amac|aksi (?:halde|takdirde)|yoksa|zira|gerekçe|gerekce|mantığı|mantigi/,
  en: /because|since|so that|the reason|therefore|which is why|that's why|in order to|to avoid|to make sure|to ensure|so we|so i |as a result|otherwise|the idea|the point|due to|given that|which means|the goal|trade-?off|rather than|instead of/,
};

/**
 * Which follow-up a character asks, if any:
 * - `topic`: the answer misses most key points, so ask about one of them;
 * - `own`: the character's own question (Elif: an example, Kerem: why, Murat: a one-line summary);
 * - `expand`: short but already concrete, so ask for more detail instead of an example;
 * - `result`: a behavioural answer that never says how it turned out;
 * - `doubt`: the answer makes a known wrong claim, so the interviewer pushes back (without
 *   giving the right answer away).
 * Nothing is asked for that the answer already gives.
 */
export type ProbeKind = 'topic' | 'own' | 'expand' | 'result' | 'doubt';

export function probeKind(id: InterviewerId, q: Question, answer: string, lang: Lang, read?: TurnSignals): ProbeKind | null {
  const s = read ?? ruleSignals(q, answer, lang);
  const hit = s.content;
  // The rules miss points said in other words, so they name a missing point only when the answer
  // matched almost nothing; otherwise the interviewer would ask about something already said.
  const offTopic = s.missing.length > 0 && hit < (s.fromAi ? 0.5 : 0.25);
  // Short, abstract and only partly on point: worth asking for something concrete.
  const vague = s.words < 30 && !s.concrete && hit < 0.75;
  const short = s.words < 30;
  const noResult = q.kind === 'davranissal' && !s.result;
  const reasoned = s.reasoned;

  // A wrong claim matters more than anything else, for every interviewer.
  if (s.wrongClaim) return 'doubt';

  switch (id) {
    case 'ik': // warm: help the candidate open up
      if (offTopic) return 'topic';
      if (noResult) return 'result';
      if (short) return s.concrete ? 'expand' : 'own';
      return null;
    case 'uzman': // technical: wants the reasoning behind it
      if (offTopic) return 'topic';
      if (!reasoned) return 'own';
      if (noResult) return 'result';
      if (vague) return 'expand';
      return null;
    case 'yonetici': // tough: wants it short, concrete and with an outcome
      if (s.words > 90) return 'own';
      if (offTopic) return 'topic';
      if (noResult) return 'result';
      if (vague) return 'expand';
      return null;
  }
}

/** The one follow-up asked before moving on to the next question, or null. */
export function followUpFor(i: Interviewer, q: Question, answer: string, lang: Lang, read?: TurnSignals): string | null {
  const s = read ?? ruleSignals(q, answer, lang);
  const kind = probeKind(i.id, q, answer, lang, s);
  // The character's rules decide whether to follow up; the AI's question, when there is one,
  // says it about what this candidate actually said.
  if (kind && s.probe) return s.probe;
  if (kind === 'topic') return s.missing.length ? fill(i.probeTopic[lang], s.missing[0]) : i.probe[lang];
  if (kind === 'own') return i.probe[lang];
  if (kind === 'expand') return i.probeExpand[lang];
  if (kind === 'result') return i.probeResult[lang];
  if (kind === 'doubt') return i.probeDoubt[lang];
  return null;
}
