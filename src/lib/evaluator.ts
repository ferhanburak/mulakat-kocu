import { findInterviewer, verdictFor } from '@/data/interviewers';
import { findUnit, type Question } from '@/data/professions';
import { pick, tt, type Bi } from './i18n';

/**
 * Offline, rule-based evaluator. It produces the same Report shape an LLM
 * evaluator would, so `evaluateSession` can later be swapped for a call to a
 * backend that asks Claude to grade against the same rubric.
 */

export type CategoryKey = 'icerik' | 'yapi' | 'netlik' | 'somutluk';

const CATEGORY_LABELS: Record<CategoryKey, Bi> = {
  icerik: { tr: 'İçerik / Bilgi', en: 'Content / Knowledge' },
  yapi: { tr: 'Yapı', en: 'Structure' },
  netlik: { tr: 'Netlik', en: 'Clarity' },
  somutluk: { tr: 'Somutluk', en: 'Concreteness' },
};
export const categoryLabel = (k: CategoryKey) => pick(CATEGORY_LABELS[k]);

export type AnswerFeedback = {
  questionId: string;
  question: string;
  answer: string;
  score: number;
  covered: string[];
  missing: string[];
  tip: string;
  ideal: string;
  /** Key points the user corrected in the self-check: label -> said it or not (see selfCheck.ts). */
  checks?: Record<string, boolean>;
  /** The rules' content (içerik) score, 0..100, kept so an AI review can replace it (see aiGrading.ts). */
  contentScore?: number;
  /** The AI's reading of the answer, when it was graded with AI. */
  ai?: AiReview;
};

export type AiReview = {
  /** Key point labels the AI found in the answer. */
  covered: string[];
  wrongClaim: boolean;
  /** What is wrong, in Turkish, when wrongClaim is true. */
  reason: string;
};

export type Report = {
  id: string;
  unitId: string;
  professionId: string;
  createdAt: string;
  overall: number;
  categories: Record<CategoryKey, number>;
  strengths: string[];
  weaknesses: string[];
  nextFocus: string;
  answers: AnswerFeedback[];
  xp: number;
  /** Who ran the interview, and their one-line verdict. */
  interviewerId?: string;
  verdict?: string;
  /** Answered against the clock (timed mode). */
  timed?: boolean;
  /** AI grading: done (scores include it), or why it couldn't run. Absent: not tried. */
  aiStatus?: 'done' | 'limit' | 'unavailable';
};

export type AnswerLang = 'tr' | 'en';

/** Language-specific signals. Phrases are matched from the start of a word. */
const RULES: Record<
  AnswerLang,
  {
    locale: string;
    fillers: string[];
    fillerPhrases: string[];
    structure: string[];
    star: { durum: string[]; gorev: string[]; aksiyon: (string | RegExp)[]; sonuc: string[] };
    example: RegExp;
  }
> = {
  tr: {
    locale: 'tr-TR',
    fillers: ['yani', 'işte', 'şey', 'aslında', 'falan', 'filan', 'hani', 'açıkçası', 'ıı', 'ee'],
    fillerPhrases: ['ne bileyim', 'nasıl desem'],
    structure: ['önce', 'öncelikle', 'ilk olarak', 'sonra', 'ardından', 'ikinci', 'son olarak', 'sonuç olarak', 'çünkü', 'bu yüzden', 'bu nedenle', 'özetle', 'kısacası'],
    star: {
      durum: ['durum', 'projede', 'çalışırken', 'şirkette', 'bir gün', 'geçen', 'önceki', 'ekibimde', 'bir keresinde'],
      gorev: ['görev', 'amacım', 'hedef', 'sorumluluğum', 'gerekiyordu', 'benden beklenen', 'rolüm'],
      aksiyon: ['yaptım', 'ettim', 'kurdum', 'önerdim', 'konuştum', 'başlattım', 'hazırladım', 'çözdüm', 'düzenledim', 'analiz ettim', 'yönettim', 'geliştirdim', 'aldım', 'verdim', 'üstlendim'],
      // How it turned out, in the many ways people say it (also typed without Turkish letters).
      sonuc: [
        'sonuç', 'sonuc', 'sonunda', 'nihayet', 'sonrasında', 'sonrasinda', 'ondan sonra', 'o günden', 'o gunden', 'o zamandan', 'artık', 'artik',
        'böylece', 'boylece', 'bu sayede', 'sayesinde', 'netice', 'başardı', 'basardi', 'başardık', 'basardik', 'başardım', 'basardim',
        'arttı', 'artti', 'azaldı', 'azaldi', 'düştü', 'dustu', 'yükseldi', 'yukseldi', 'iyileşti', 'iyilesti', 'düzeldi', 'duzeldi',
        'çözüldü', 'cozuldu', 'çözdük', 'cozduk', 'hallettik', 'hallettim', 'halloldu', 'tamamlandı', 'tamamlandi', 'tamamladık', 'tamamladik',
        'tamamladım', 'tamamladim', 'bitirdik', 'bitirdim', 'teslim ettik', 'teslim ettim', 'yetiştirdik', 'yetistirdik', 'kazandık', 'kazandik',
        'kazandım', 'kazandim', 'memnun kaldı', 'memnun kaldi', 'memnun oldu', 'teşekkür etti', 'tesekkur etti', 'takdir', 'ödül', 'odul', 'terfi',
        'öğrendim', 'ogrendim', 'öğrendik', 'ogrendik', 'ders çıkardım', 'ders cikardim', 'fark ettim', 'tasarruf', 'hızlandı', 'hizlandi',
        'kısaldı', 'kisaldi', 'yarıya', 'yariya', 'geri döndü', 'geri dondu', 'devam etti', '%',
      ],
    },
    example:
      /örneğin|ornegin|mesela|bir keresinde|bir seferinde|bir defasında|bir defasinda|geçen (?:yıl|ay|hafta|dönem)|gecen (?:yil|ay|hafta|donem)|projede|önceki (?:işimde|şirketimde)|onceki (?:isimde|sirketimde)|eski (?:işimde|isimde)|staj|okulda|üniversitede|universitede|bitirme projesi|dönem projesi|donem projesi|bir müşteri|bir musteri|(?:^|\s)(?:iki|üç|uc|dört|dort|beş|bes|altı|alti|yedi|sekiz|dokuz|on|yirmi|otuz|elli|yüz|yuz|bin) (?:gün|gun|hafta|ay|yıl|yil|kişi|kisi|saat|dakika|müşteri|musteri|proje)/,
  },
  en: {
    locale: 'en-US',
    fillers: ['um', 'uh', 'erm', 'like', 'basically', 'actually', 'literally', 'honestly'],
    fillerPhrases: ['you know', 'kind of', 'sort of', 'i mean'],
    structure: ['first', 'firstly', 'second', 'secondly', 'third', 'then', 'next', 'after that', 'finally', 'lastly', 'because', 'therefore', 'as a result', "that's why", 'that is why', 'so that', 'to sum up', 'in short', 'overall', 'for this reason'],
    star: {
      durum: ['when i was', 'in my last', 'in my previous', 'at my previous', 'at my last', 'last year', 'once', 'we were', 'our team', 'the project', 'situation', 'at the time'],
      gorev: ['my task', 'my goal', 'my role', 'i was responsible', 'i had to', 'i needed to', 'the goal was', 'we needed to', 'objective', 'responsib'],
      aksiyon: [/\bi (?:\w+ed|built|set up|led|wrote|met|spoke|took|made|ran|chose|drove|brought|sought|began|found|gave|held|kept|broke|put)\b/, 'we decided', 'i decided'],
      sonuc: [
        'as a result', 'in the end', 'eventually', 'finally', 'afterwards', 'since then', 'ever since', 'from then on', 'which led to', 'led to',
        'resulted in', 'the result', 'the outcome', 'thanks to', 'we delivered', 'delivered', 'shipped', 'launched', 'finished', 'completed',
        'solved', 'fixed', 'resolved', 'worked out', 'i learned', 'we learned', 'taught me', 'increased', 'decreased', 'reduced', 'improved',
        'saved', 'cut ', 'grew', 'dropped', 'went up', 'went down', 'doubled', 'halved', 'percent', '%', 'on time', 'promoted', 'praised',
        'thanked', 'was happy', 'were happy', 'satisfied', 'now we', 'no longer',
      ],
    },
    example:
      /for example|for instance|such as|e\.g\.|in my last|in my previous|at my previous|my last job|my previous job|last (?:year|month|week|semester)|\bonce\b|when i was|internship|at school|in college|at university|a client|one client|a customer|\b(?:two|three|four|five|six|seven|eight|nine|ten|twenty|fifty|hundred|thousand) (?:days|weeks|months|years|people|hours|minutes|customers|clients|projects)\b/,
  },
};

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LETTER = 'a-z0-9çğıöşüâîû';
/** True when `stem` starts a word in `text` (so "get" doesn't match "target"). */
const startsWord = (text: string, stem: string) => new RegExp(`(^|[^${LETTER}])${escapeRe(stem)}`).test(text);

/**
 * Evens out spellings before matching. Turkish lower-cases a capital I to dotless ı, so
 * acronyms written in capitals (KPI, API, CI) would never match their stems; and people
 * write kâr/kar and şikâyet/şikayet alike. Phone keyboards type ’ for '. Keeps the length (see blankOut).
 */
const fold = (s: string, locale: string) => {
  const t = s.replace(/’/g, "'");
  return locale === 'tr-TR' ? t.replace(/ı/g, 'i').replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u') : t;
};

const SOFT: Record<string, string> = { p: 'b', ç: 'c', t: 'd', k: 'ğ' };
/** Common nouns that drop their last vowel before a vowel suffix (izin → izni), folded. */
const DROPS_VOWEL = new Set([
  'izin', 'fikir', 'şehir', 'isim', 'resim', 'kisim', 'metin', 'zihin', 'beyin', 'akil', 'nakit', 'vakit', 'hüküm',
  'şekil', 'devir', 'nesil', 'emir', 'sabir', 'asil', 'keşif', 'kesim', 'ömür', 'omuz', 'ağiz', 'burun',
]);
/** Turkish noun endings (plural, possessive, case) that may follow a very short stem, folded. */
const NOUN_ENDING =
  '(?:l[ae]r)?(?:[iuü]m[iuü]z|[iuü]n[iuü]z|s[iuü]|[iuü][mn]?)?(?:n?[dt][ae](?:n|ki)?|n?[iuü]n|[yn]?l[ae]|[yn]?[aeiuü])?';

/**
 * Regex sources for the ways a (folded, lower-case) stem may start a word.
 * - One or two letters would match almost anything as a prefix ("ci" in "cihaz", "am" in
 *   "ama"), so they need the whole word, or the word plus a noun ending.
 * - Turkish softens a final p/ç/t/k before a vowel (önbellek → önbelleğe, stok → stoğu),
 *   narrows a final a/e before -yor (izle → izliyor), and some nouns drop a vowel (izin → izni).
 * - English drops a final e before -ing/-ed (cache → caching).
 */
const variants = (stem: string, locale: string): string[] => {
  const src = escapeRe(stem);
  const tr = locale === 'tr-TR';
  if (/^[a-zçğöşü0-9]{1,2}$/.test(stem)) {
    const end = `(?![${LETTER}])`;
    if (!tr) return [`${src}s?${end}`];
    // Without a Turkish letter it is usually an acronym, where one extra letter makes another word (am → ama).
    const ending = /[çğöşü]/.test(stem) ? NOUN_ENDING : `(?:(?=[${LETTER}]{2})${NOUN_ENDING})?`;
    return [`${src}${ending}${end}`];
  }
  if (stem.includes(' ')) return [src];
  const out = [src];
  const last = stem[stem.length - 1];
  const head = escapeRe(stem.slice(0, -1));
  if (!tr) {
    if (stem.length >= 5 && last === 'e') out.push(head);
    return out;
  }
  if (last in SOFT) {
    if (stem.length >= 5) out.push(head);
    else if (stem.length === 4) out.push(`${head}${SOFT[last]}[aeioöuü]`);
  }
  if (stem.length >= 4 && /[ae]/.test(last)) out.push(`${head}[iuü]yor`);
  if (DROPS_VOWEL.has(stem)) out.push(`${escapeRe(stem.slice(0, -2))}${last}[aeiuü]`);
  return out;
};
const hasAny = (text: string, stems: (string | RegExp)[], locale: string) => {
  const folded = fold(text, locale);
  return stems.some((s) =>
    typeof s === 'string'
      ? new RegExp(`(^|[^${LETTER}])(?:${variants(fold(s.toLocaleLowerCase(locale), locale), locale).join('|')})`).test(folded)
      : s.test(text),
  );
};
/**
 * Whether a wrong-claim pattern appears: its parts in order, each starting a word, with short
 * gaps that stay inside one clause (no . ! ? ; or comma in between). A claim the same clause
 * goes on to reject ("her şeyi global tutmak yanlış", "… koymaktan kaçınırım") doesn't count.
 */
const REJECTED = /^[^.!?;,]*(?:değil|yanliş|hatali|kaçin|sanil|(?:is|are|would be) (?:wrong|a myth|a mistake))/;
const hasTrap = (text: string, patterns: string[], locale: string) => {
  const folded = fold(text, locale);
  return patterns.some((p) => {
    const parts = fold(p.toLocaleLowerCase(locale), locale).split('...').map((s) => s.trim()).filter(Boolean);
    const body = parts.map(escapeRe).join('[^.!?;,]{0,30}?');
    const claims = [...folded.matchAll(new RegExp(`(^|[^${LETTER}])${body}`, 'g'))];
    return claims.some((m) => !REJECTED.test(folded.slice(m.index + m[0].length)));
  });
};

/** Whether `text` mentions a concept, matched the same way answers are scored. */
export function mentions(text: string, stems: string[], lang: AnswerLang): boolean {
  const locale = RULES[lang].locale;
  return hasAny(text.toLocaleLowerCase(locale), stems, locale);
}

/** Replaces every word that starts with one of the stems with a blank, e.g. for "fill in the concept" items. */
export function blankOut(text: string, stems: string[], lang: AnswerLang): string {
  const locale = RULES[lang].locale;
  const all = stems.flatMap((st) => variants(fold(st.toLocaleLowerCase(locale), locale), locale)).sort((x, y) => y.length - x.length);
  if (all.length === 0) return text;
  const re = new RegExp(`(^|[^${LETTER}])(${all.join('|')})[${LETTER}'’-]*`, 'g');
  // Lower-casing keeps the length (tr-TR maps İ to i), so indices line up with the original.
  const lower = fold(text.toLocaleLowerCase(locale), locale);
  let out = '';
  let last = 0;
  for (const m of lower.matchAll(re)) {
    const start = m.index + m[1].length;
    out += text.slice(last, start) + '____';
    last = m.index + m[0].length;
  }
  return out + text.slice(last);
}

/** Words that fill an answer without saying anything, as folded word starts. */
const EMPTY_WORDS: Record<AnswerLang, RegExp> = {
  tr: new RegExp(
    '^(?:' +
      'bir|ama|fakat|ancak|ile|için|gibi|kadar|göre|daha|çok|biraz|bazi|her|hep|tüm|bütün|hiç|yani|işte|şey|tabii|' +
      'bence|bana|beni|benim|bizim|kendi|onlar|bunlar|şunlar|bunu|bunun|buna|onun|hangi|nasil|neden|nedir|nere|olarak|' +
      'olan|oldu|olur|olmak|olma|olabil|var|yok|değil|değiş|farkl|ayri|ayni|önem|temel|genel|konu|durum|şekil|şekild|' +
      'iyi|güzel|doğru|gerek|lazim|yapar|yapil|yapmak|yapiyor|eder|edil|etmek|bilmi|bilgi|bilin|düşün|dikkat|avantaj|' +
      'dezavantaj|kullan|özellik|çeşit|tür|taraf|alan|açi|uygun|seç|bakar|bakmak|çünkü|zaman|sonra|önce|hem|veya|ayrica|' +
      'kavram|terim|soru|cevap|şart|ihtiya|sektör|hepsi|birbir' +
      ')',
  ),
  en: new RegExp(
    '^(?:' +
      'the|and|but|for|with|from|that|this|these|those|they|them|their|there|then|than|you|your|our|are|was|were|' +
      'has|have|had|can|could|should|would|will|must|may|might|not|all|any|some|each|every|both|many|much|more|most|' +
      'very|really|just|also|like|about|which|what|when|where|how|why|who|its|depend|differ|import|basic|general|' +
      'thing|stuff|good|great|nice|well|need|use|using|used|make|made|think|know|believe|feel|topic|concept|term|' +
      'question|answer|situation|case|type|kind|side|advantage|disadvantage|pros|cons|because|one|two|other|same' +
      ')',
  ),
};
/** How many new, meaningful words an answer needs for each extra point it makes only with the question's words. */
const NEW_WORDS_PER_ECHO = 5;

/** Distinct meaningful words in the answer that aren't just the question's words (any ending) again. */
function newWords(text: string, question: string, lang: AnswerLang): number {
  const locale = RULES[lang].locale;
  const split = (x: string) => fold(x, locale).split(new RegExp(`[^${LETTER}]+`)).filter((w) => w.length >= 3);
  const root = (w: string) => w.slice(0, 4);
  const asked = new Set(split(question).map(root));
  return new Set(split(text).filter((w) => !EMPTY_WORDS[lang].test(w) && !asked.has(root(w))).map(root)).size;
}

/**
 * The concepts an answer covers. A point matched only by words already in the question
 * ("UART, SPI and I2C are protocols") is free once, so short honest answers still count;
 * each further one needs enough of the answer's own words, so repeating the question can't
 * add up to a good score.
 */
function coveredConcepts(q: Question, text: string, lang: AnswerLang) {
  const { locale } = RULES[lang];
  const question = q.text.toLocaleLowerCase(locale);
  let echoes = 1 + Math.floor(newWords(text, question, lang) / NEW_WORDS_PER_ECHO);
  return q.concepts.filter((cn) => {
    const hits = cn.stems.filter((st) => hasAny(text, [st], locale));
    if (hits.length === 0) return false;
    if (hits.some((st) => !hasAny(question, [st], locale))) return true;
    return echoes-- > 0;
  });
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

function scoreAnswer(q: Question, raw: string, lang: AnswerLang) {
  const R = RULES[lang];
  const text = raw.toLocaleLowerCase(R.locale);
  const words = text.split(/\s+/).filter(Boolean);
  const wc = words.length;

  const hits = coveredConcepts(q, text, lang);
  const covered = hits.map((cn) => cn.label);
  const missing = q.concepts.filter((cn) => !hits.includes(cn)).map((cn) => cn.label);
  const mistakes = (q.traps ?? []).filter((tr) => hasTrap(text, tr.patterns, R.locale)).map((tr) => tr.label);
  // Each wrong claim costs as much as missing about half of the key points.
  const content = Math.max(0, covered.length / Math.max(1, q.concepts.length) - mistakes.length * 0.5);
  const icerik = clamp(content * 100);

  let yapi: number;
  if (q.kind === 'davranissal') {
    const parts = Object.values(R.star).filter((stems) => hasAny(text, stems, R.locale)).length;
    yapi = clamp((parts / 4) * 100);
  } else {
    const markers = R.structure.filter((m) => startsWord(text, m)).length;
    yapi = clamp(30 + markers * 25);
  }

  const fillerCount =
    words.filter((w) => R.fillers.includes(w.replace(/[.,!?;:]/g, ''))).length +
    R.fillerPhrases.reduce((n, p) => n + (text.split(p).length - 1), 0);
  const sentences = raw.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const avgSentence = wc / Math.max(1, sentences.length);
  let netlik = 100;
  if (wc < 25) netlik -= 45;
  else if (wc < 45) netlik -= 20;
  if (wc > 220) netlik -= 25;
  if (avgSentence > 32) netlik -= 20;
  netlik -= Math.min(40, fillerCount * 10);
  netlik = clamp(netlik);

  const numbers = (raw.match(/\d+/g) || []).length;
  const example = R.example.test(text);
  const somutluk = clamp(20 + Math.min(3, numbers) * 20 + (example ? 30 : 0));

  const score = clamp(icerik * 0.45 + yapi * 0.2 + netlik * 0.2 + somutluk * 0.15);

  let tip: string;
  const gaps = missing.slice(0, 2).join(', ');
  if (mistakes.length > 0)
    tip = tt(`Cevabında bir yanlış olabilir. Doğrusu: ${mistakes[0]}.`, `There may be a mistake in your answer. What’s right: ${mistakes[0]}.`);
  else if (wc < 25) tip = tt('Cevap çok kısa. Düşünceni 3–5 cümlede, gerekçesiyle anlat.', 'The answer is too short. Explain your thinking in 3–5 sentences, with your reasoning.');
  else if (missing.length > 0) tip = tt(`Şunlara değinseydin daha güçlü olurdu: ${gaps}.`, `It would be stronger if you had covered: ${gaps}.`);
  else if (q.kind === 'davranissal' && yapi < 75)
    tip = tt('Durum → Görev → Aksiyon → Sonuç sırasını belirgin kur, sonucu rakamla bitir.', 'Make the Situation → Task → Action → Result order clear, and end with a number.');
  else if (somutluk < 60) tip = tt('Bir rakam veya gerçek bir örnek ekle; somutluk ikna ediciliği artırır.', 'Add a number or a real example; being concrete makes you more convincing.');
  else if (fillerCount > 1)
    tip = lang === 'en' ? `Cut down on filler words (${fillerCount} like “um/like/basically”).` : `Dolgu kelimeleri azalt (${fillerCount} adet “yani/işte/şey”).`;
  else tip = tt('Güçlü bir cevap. Daha kısa ve vurucu bir açılış cümlesiyle bir üst seviyeye çıkar.', 'A strong answer. A shorter, punchier opening sentence would take it to the next level.');

  const result = hasAny(text, R.star.sonuc, R.locale);
  return { score, covered, missing, mistakes, content, tip, cats: { icerik, yapi, netlik, somutluk }, fillerCount, wc, numbers, example, result };
}

/** Quick read of one answer (same rules as the report), for the interviewer's live reactions. */
export function answerSignals(q: Question, answer: string, lang: AnswerLang) {
  const r = scoreAnswer(q, answer, lang);
  return {
    score: r.score,
    covered: r.covered,
    missing: r.missing,
    /** Wrong claims the answer makes (see Question.traps). */
    mistakes: r.mistakes,
    /** Share of key points covered, 0..1, minus a penalty for each wrong claim. */
    content: r.content,
    words: r.wc,
    /** Gives an example or a number. */
    concrete: r.example || r.numbers > 0,
    /** Says how things turned out (the R of STAR). */
    result: r.result,
  };
}

export async function evaluateSession(
  professionId: string,
  unitId: string,
  items: { question: Question; answer: string }[],
  interviewerId?: string,
  opts: { timed?: boolean; bonusXp?: number } = {},
): Promise<Report> {
  const lang: AnswerLang = findUnit(unitId)?.track.lang === 'en' ? 'en' : 'tr';
  const scored = items.map((it) => ({ it, r: scoreAnswer(it.question, it.answer, lang) }));
  const n = Math.max(1, scored.length);
  const avg = (k: CategoryKey) => clamp(scored.reduce((s, x) => s + x.r.cats[k], 0) / n);
  const categories: Record<CategoryKey, number> = {
    icerik: avg('icerik'),
    yapi: avg('yapi'),
    netlik: avg('netlik'),
    somutluk: avg('somutluk'),
  };
  const overall = clamp(scored.reduce((s, x) => s + x.r.score, 0) / n);

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const say = {
    icerik: [
      tt('Konuya hâkimsin, temel kavramlara değindin.', 'You know the subject and covered the key concepts.'),
      tt('Bazı temel kavramları atladın; cevaplar yüzeysel kaldı.', 'You skipped some key concepts; the answers stayed shallow.'),
    ],
    yapi: [
      tt('Cevapların düzenli ve takip edilmesi kolay.', 'Your answers are well organized and easy to follow.'),
      tt('Cevaplarda net bir yapı yok; STAR veya “önce/sonra” akışı kullan.', 'Your answers lack a clear structure; use STAR or a “first/then” flow.'),
    ],
    netlik: [
      tt('Açık ve öz konuşuyorsun.', 'You speak clearly and concisely.'),
      tt('Cevaplar ya çok kısa ya çok dağınık; uzunluğu ve cümleleri dengele.', 'Answers are either too short or too scattered; balance length and sentences.'),
    ],
    somutluk: [
      tt('Örnek ve rakamlarla ikna edicisin.', 'You are convincing with examples and numbers.'),
      tt('Rakam ve gerçek örnek eksik; iddialarını kanıtla.', 'Numbers and real examples are missing; back up your claims.'),
    ],
  };
  (Object.keys(categories) as CategoryKey[]).forEach((k) => {
    if (categories[k] >= 70) strengths.push(say[k][0]);
    else if (categories[k] < 55) weaknesses.push(say[k][1]);
  });
  const totalFillers = scored.reduce((s, x) => s + x.r.fillerCount, 0);
  if (totalFillers >= 3)
    weaknesses.push(tt(`Toplam ${totalFillers} dolgu kelime kullandın (“yani”, “işte”...).`, `You used ${totalFillers} filler words in total (“um”, “like”...).`));
  if (strengths.length === 0) strengths.push(tt('Tüm soruları cevaplayarak seansı tamamladın, devam!', 'You answered every question and finished the session, keep going!'));
  if (weaknesses.length === 0) weaknesses.push(tt('Belirgin bir eksik yok; bir üst seviyeyi dene.', 'No clear gaps; try the next level.'));

  const weakest = (Object.keys(categories) as CategoryKey[]).sort((a, b) => categories[a] - categories[b])[0];
  const nextFocus = tt('Sonraki odak: ', 'Next focus: ') + `${categoryLabel(weakest)}. ${say[weakest][1]}`;

  return {
    id: `${Date.now()}`,
    unitId,
    professionId,
    createdAt: new Date().toISOString(),
    overall,
    categories,
    strengths,
    weaknesses,
    nextFocus,
    xp: 10 + Math.round(overall / 5) + (opts.timed ? (opts.bonusXp ?? 0) : 0),
    interviewerId,
    timed: opts.timed || undefined,
    verdict: interviewerId ? verdictFor(findInterviewer(interviewerId), overall)[lang] : undefined,
    answers: scored.map(({ it, r }) => ({
      questionId: it.question.id,
      question: it.question.text,
      answer: it.answer,
      score: r.score,
      covered: r.covered,
      missing: r.missing,
      tip: r.tip,
      ideal: it.question.ideal,
      contentScore: r.cats.icerik,
    })),
  };
}

export const PASS_SCORE = 60;
