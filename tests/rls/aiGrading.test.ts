/**
 * @jest-environment node
 */
import type { Client } from 'pg';

import { as, connect, createUser, describeDb, errorCode } from './db';

const DENIED = '42501';

let db: Client;
let alice: string;

beforeAll(async () => {
  if (!process.env.SUPABASE_DB_URL) return;
  db = await connect();
  await db.query('begin');
  alice = await createUser(db, 'Alice');
  await db.query('commit');
});

afterAll(async () => {
  if (!db) return;
  await db.query('delete from auth.users where id = $1', [alice]);
  await db.end();
});

describeDb('AI grading allowance is only for the Edge Function', () => {
  it('users and guests can neither read the usage nor spend allowance', async () => {
    // One query per transaction: after a denied query, Postgres refuses the rest of it (25P02).
    for (const who of [alice, null]) {
      expect(await as(db, who, () => errorCode(db.query('select * from public.ai_grading_usage')))).toBe(DENIED);
      expect(await as(db, who, () => errorCode(db.query("select public.take_ai_grading($1, 'report', 10)", [alice])))).toBe(DENIED);
    }
  });

  it('counts requests per day and stops at the limit', async () => {
    await db.query('begin');
    try {
      await db.query('set local role service_role');
      const take = async (kind: string) => (await db.query('select public.take_ai_grading($1, $2, 2) as ok', [alice, kind])).rows[0].ok;
      expect([await take('report'), await take('report'), await take('report')]).toEqual([true, true, false]);
      // Live turns have their own count.
      expect(await take('turn')).toBe(true);
    } finally {
      await db.query('rollback');
    }
  });
});
