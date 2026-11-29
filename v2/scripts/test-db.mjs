// DB 마이그레이션 + 보안(RLS) 검사: 실제 Postgres(PGlite)에 Supabase 흉내 auth 스키마를 만들고 사용자 A/B로 확인한다.
// 실행: npm run test:db
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import fs from 'node:fs';
const db = new PGlite({ extensions: { pgcrypto } });
const M = new URL('../../supabase/migrations/', import.meta.url).pathname;
// Supabase 흉내: auth 스키마·역할·함수
await db.exec(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}'::jsonb, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true),''),'service_role') $$;
grant usage on schema public, auth to anon, authenticated, service_role;
grant execute on function auth.uid(), auth.role() to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`);
for (const f of fs.readdirSync(M).sort()) {
  try { await db.exec(fs.readFileSync(M + f, 'utf8')); console.log('OK', f); }
  catch (e) { console.log('FAIL', f, e.message); process.exit(1); }
}

const A = '11111111-1111-1111-1111-111111111111', B = '22222222-2222-2222-2222-222222222222';
await db.exec(`insert into auth.users(id, raw_user_meta_data) values ('${A}','{"name":"대표"}'),('${B}','{"name":"남"}')`);
const as = async (uid, sql) => {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','${uid}',false), set_config('request.jwt.claim.role','authenticated',false);`);
  try { return await db.query(sql); } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub','',false), set_config('request.jwt.claim.role','',false);`); }
};
let failed = 0;
const show = async (label, p) => {
  const blocked = label.includes('(blocked?)') || label.includes('(insufficient?)');
  try { const r = await p; const rows = r.rows ?? r; const leaked = label === 'B sees A brain?' && Number(rows[0].count) !== 0;
    if (blocked || leaked) { failed++; console.log('✗', label, JSON.stringify(rows)); } else console.log('✓', label, JSON.stringify(rows)); }
  catch (e) { if (blocked) console.log('✓', label, '→ 막힘:', e.message); else { failed++; console.log('✗', label, e.message); } }
};
await show('profiles(signup trigger)', db.query('select id, plan_id from public.profiles'));
await show('A balance', as(A, 'select public.credit_balance() as b'));
await show('A insert brain', as(A, `insert into public.brain_items(kind,text) values ('tone','친근한 존댓말') returning user_id`));
await show('B sees A brain?', as(B, 'select count(*) from public.brain_items'));
await show('A sees own brain', as(A, 'select count(*) from public.brain_items'));
await show('A insert skill', as(A, `insert into public.skills(id,name) values ('blog','블로그') returning id`));
await show('A insert run', as(A, `insert into public.skill_runs(skill_id,output,provider) values ('blog','x','connector') returning id`));
await show('A change plan (blocked?)', as(A, `update public.profiles set plan_id='pro' returning plan_id`));
await show('A insert ledger (blocked?)', as(A, `insert into public.credit_ledger(user_id,delta,reason) values ('${A}',1000,'hack')`));
await db.exec(`insert into public.subscriptions(user_id, plan_id, status, billing_key_encrypted) values ('${A}','pro','active','SECRET')`).catch(e=>console.log('sub insert',e.message));
await show('A read sub safe cols', as(A, `select plan_id, status from public.subscriptions`));
await show('A read billing key (blocked?)', as(A, `select billing_key_encrypted from public.subscriptions`));
await show('A read mcp tokens', as(A, `select count(*) from public.mcp_tokens`));
await show('A insert mcp token (blocked?)', as(A, `insert into public.mcp_tokens(user_id, token_hash) values ('${A}','x')`));
await show('service apply_credits -5', db.query(`select public.apply_credits('${A}', -5, 'run', 'r1')`));
await show('A balance after', as(A, 'select public.credit_balance() as b'));
await show('A apply_credits itself (blocked?)', as(A, `select public.apply_credits('${A}', 500, 'hack', 'x')`));
await show('A updates run posted', as(A, `update public.skill_runs set posted='as_is' returning posted`));
await show('A updates run output (blocked?)', as(A, `update public.skill_runs set output='changed' returning output`));
await show('service apply_credits -999 (insufficient?)', db.query(`select public.apply_credits('${A}', -999, 'run', 'r2')`));

const slots = ['left1','left2','left3','left4','right1','right2','right3','right4'];
await show('A insert 8 teams', as(A, `insert into public.workplace_teams(name,slot) select '팀'||s, s from unnest(array['${slots.join("','")}']) s returning slot`));
await show('A insert 9th team (blocked?)', as(A, `insert into public.workplace_teams(name,slot) values ('아홉','left1')`));
await show('B sees A teams?', as(B, 'select count(*) from public.workplace_teams').then(r => { if (Number(r.rows[0].count) !== 0) throw new Error('leak'); return r; }));
await show('B inserts team for A (blocked?)', as(B, `insert into public.workplace_teams(user_id,name,slot) values ('${A}','x','left1')`));

if (failed) { console.log(`\n실패 ${failed}건`); process.exit(1); } else console.log('\nDB 보안 검사 모두 통과');
