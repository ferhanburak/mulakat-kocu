// AI reading of interview answers for a signed-in user:
// - { items: [...] }  grades a finished interview (the report),
// - { turn: {...} }   reads one answer during the interview, to pick the follow-up.
// Deploy: npx supabase functions deploy grade-answers
// Secrets (never in the app): CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, optionally GEMINI_API_KEY,
// AI_GRADING_DAILY_LIMIT (reports per user per day, default 10) and AI_TURN_DAILY_LIMIT (turns, default 60).
import { withSupabase } from 'npm:@supabase/server@1';
import { BadRequest, Unavailable, checkItems, gradeItems, readTurn } from '../_shared/grading.ts';

const limit = (name: string, fallback: number) => Number(Deno.env.get(name) ?? '') || fallback;
const LIMITS = { report: limit('AI_GRADING_DAILY_LIMIT', 10), turn: limit('AI_TURN_DAILY_LIMIT', 60) };

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') return Response.json({ error: 'method' }, { status: 405 });
    const userId = ctx.userClaims?.sub ?? ctx.jwtClaims?.sub;
    if (!userId) return Response.json({ error: 'signed_out' }, { status: 401 });

    let kind: 'report' | 'turn';
    let items;
    try {
      const body = await req.json();
      kind = body?.turn ? 'turn' : 'report';
      items = checkItems(kind === 'turn' ? { items: [body.turn] } : body);
    } catch (e) {
      return Response.json({ error: e instanceof BadRequest ? e.message : 'bad json' }, { status: 400 });
    }

    // Counts the request against the user's daily allowance (see the ai_grading migration).
    const { data: allowed, error } = await ctx.supabaseAdmin.rpc('take_ai_grading', { p_user: userId, p_kind: kind, p_limit: LIMITS[kind] });
    if (error) return Response.json({ error: 'usage' }, { status: 500 });
    if (!allowed) return Response.json({ error: 'daily_limit' }, { status: 429 });

    const env = {
      cloudflareAccountId: Deno.env.get('CLOUDFLARE_ACCOUNT_ID'),
      cloudflareToken: Deno.env.get('CLOUDFLARE_API_TOKEN'),
      geminiKey: Deno.env.get('GEMINI_API_KEY'),
    };
    try {
      return Response.json(kind === 'turn' ? await readTurn(items[0], env) : await gradeItems(items, env));
    } catch (e) {
      // Answers are never logged; provider messages only.
      console.error('grading failed', kind, e instanceof Unavailable ? e.message : String(e));
      return Response.json({ error: 'unavailable' }, { status: 503 });
    }
  }),
};
