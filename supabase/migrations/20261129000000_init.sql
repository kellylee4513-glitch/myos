-- MYAI OS 초기 스키마 (MVP: My Brain / My Skills / 스킬 피드백 + 요금제·크레딧)
-- 모든 테이블 RLS 사용. 사용자는 자기 행(auth.uid())만 다룬다.
-- subscriptions / payments / credit_ledger 는 사용자 쓰기 정책이 없다 → service role(서버)만 기록.

create extension if not exists pgcrypto;

-- ───────────────────────── enums
do $$ begin
  create type public.brain_kind as enum ('brand', 'tone', 'customer', 'product');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.candidate_status as enum ('pending', 'approved', 'held');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.posted_kind as enum ('as_is', 'edited', 'unused');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.task_status as enum ('idea', 'make', 'appr', 'sched', 'done');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.subscription_status as enum ('trialing', 'active', 'past_due', 'canceled', 'expired');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.payment_status as enum ('ready', 'done', 'canceled', 'failed', 'refunded');
exception when duplicate_object then null; end $$;

-- ───────────────────────── updated_at helper
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ───────────────────────── plans (모든 로그인 사용자 읽기)
create table if not exists public.plans (
  id text primary key check (id in ('free', 'starter', 'pro')),
  name text not null,
  monthly integer not null default 0,
  yearly_per_month integer not null default 0,
  credits integer not null default 0,
  features text[] not null default '{}',
  sort integer not null default 0
);

insert into public.plans (id, name, monthly, yearly_per_month, credits, features, sort) values
  ('free',    '무료',   0,     0,     30,   array['사업 기억', '스킬 3개'], 0),
  ('starter', '스타터', 14900, 12400, 300,  array['스킬 무제한', '피드백 학습', '매주 반복'], 1),
  ('pro',     '프로',   29900, 24900, 1000, array['스타터 기능 전부', 'Workplace AI 팀', '예약 발행', '우선 처리'], 2)
on conflict (id) do update set
  name = excluded.name, monthly = excluded.monthly, yearly_per_month = excluded.yearly_per_month,
  credits = excluded.credits, features = excluded.features, sort = excluded.sort;

-- ───────────────────────── profiles (id = auth.users.id)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  plan_id text not null default 'free' references public.plans (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ───────────────────────── brain_items
create table if not exists public.brain_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind public.brain_kind not null,
  text text not null,
  source text,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists brain_items_user_idx on public.brain_items (user_id, kind);
create trigger brain_items_touch before update on public.brain_items
  for each row execute function public.touch_updated_at();

-- ───────────────────────── skills (id = 사용자별 슬러그, 예: 'blog')
create table if not exists public.skills (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  name text not null,
  description text not null default '',
  fields jsonb not null default '[]'::jsonb,
  version integer not null default 1,
  credits integer not null default 5,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create trigger skills_touch before update on public.skills
  for each row execute function public.touch_updated_at();

-- ───────────────────────── skill_rules
create table if not exists public.skill_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  skill_id text not null,
  text text not null,
  version integer not null default 1,
  locked boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (user_id, skill_id) references public.skills (user_id, id) on delete cascade
);
create index if not exists skill_rules_skill_idx on public.skill_rules (user_id, skill_id);

-- ───────────────────────── rule_candidates (사용자가 승인한 것만 skill_rules 로 반영)
create table if not exists public.rule_candidates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  skill_id text not null,
  feedback text not null,
  text text not null,
  reason text not null default '',
  status public.candidate_status not null default 'pending',
  run_id uuid,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  foreign key (user_id, skill_id) references public.skills (user_id, id) on delete cascade
);
create index if not exists rule_candidates_skill_idx on public.rule_candidates (user_id, skill_id, status);

-- ───────────────────────── skill_runs
create table if not exists public.skill_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  skill_id text not null,
  inputs jsonb not null default '{}'::jsonb,
  output text not null default '',
  provider text not null default 'sample' check (provider in ('anthropic', 'sample')),
  model text,
  credits_used integer not null default 0,
  applied_rule_ids uuid[] not null default '{}',
  posted public.posted_kind,
  created_at timestamptz not null default now()
);
create index if not exists skill_runs_user_idx on public.skill_runs (user_id, created_at desc);

-- ───────────────────────── content_tasks
create table if not exists public.content_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  skill text not null default '',
  channel text not null default '',
  status public.task_status not null default 'idea',
  due text,
  progress integer check (progress between 0 and 100),
  posted public.posted_kind,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists content_tasks_user_idx on public.content_tasks (user_id, status);
create trigger content_tasks_touch before update on public.content_tasks
  for each row execute function public.touch_updated_at();

-- ───────────────────────── subscriptions (service role 전용 쓰기)
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id text not null references public.plans (id),
  status public.subscription_status not null default 'active',
  billing_key_encrypted text,
  customer_key text,
  next_billing_at timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists subscriptions_one_live_per_user
  on public.subscriptions (user_id) where status in ('trialing', 'active', 'past_due');
create index if not exists subscriptions_due_idx on public.subscriptions (next_billing_at) where status = 'active';
create trigger subscriptions_touch before update on public.subscriptions
  for each row execute function public.touch_updated_at();

-- ───────────────────────── credit_ledger (service role 전용 쓰기, 잔액 = sum(delta))
create table if not exists public.credit_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  delta integer not null,
  reason text not null,
  ref text,
  created_at timestamptz not null default now()
);
create index if not exists credit_ledger_user_idx on public.credit_ledger (user_id, created_at desc);

-- ───────────────────────── payments (service role 전용 쓰기)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  order_id text not null unique,
  payment_key text,
  amount integer not null check (amount >= 0),
  status public.payment_status not null default 'ready',
  kind text not null default 'subscription' check (kind in ('subscription', 'topup')),
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payments_user_idx on public.payments (user_id, created_at desc);
create trigger payments_touch before update on public.payments
  for each row execute function public.touch_updated_at();

-- ───────────────────────── RLS
alter table public.plans           enable row level security;
alter table public.profiles        enable row level security;
alter table public.brain_items     enable row level security;
alter table public.skills          enable row level security;
alter table public.skill_rules     enable row level security;
alter table public.rule_candidates enable row level security;
alter table public.skill_runs      enable row level security;
alter table public.content_tasks   enable row level security;
alter table public.subscriptions   enable row level security;
alter table public.credit_ledger   enable row level security;
alter table public.payments        enable row level security;

-- plans: 로그인 사용자 읽기 전용
create policy plans_read on public.plans for select to authenticated using (true);

-- profiles: 본인만 읽기/수정 (생성은 트리거, plan_id 변경은 아래 트리거로 차단)
create policy profiles_select on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- 사용자 소유 데이터: 본인 행 전체 권한
create policy brain_items_own on public.brain_items for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy skills_own on public.skills for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy skill_rules_own on public.skill_rules for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy rule_candidates_own on public.rule_candidates for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy content_tasks_own on public.content_tasks for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- skill_runs: 본인 행 읽기/기록. 기록 후에는 posted 만 수정 가능 (아래 트리거). 크레딧 차감은 서버가 따로 한다.
create policy skill_runs_own on public.skill_runs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 결제·크레딧: 본인 읽기만. insert/update/delete 정책 없음 → service role 만 쓰기.
create policy subscriptions_select on public.subscriptions for select to authenticated using (user_id = auth.uid());
create policy credit_ledger_select on public.credit_ledger for select to authenticated using (user_id = auth.uid());
create policy payments_select on public.payments for select to authenticated using (user_id = auth.uid());

-- 빌링키 컬럼은 사용자에게 노출하지 않는다 (테이블 권한을 회수하고 안전한 컬럼만 다시 허용)
revoke all on public.subscriptions from anon, authenticated;
grant select (id, user_id, plan_id, status, next_billing_at, cancel_at_period_end, created_at, updated_at)
  on public.subscriptions to authenticated;

-- 사용자가 profiles.plan_id 를 직접 바꾸지 못하게 막는다 (service role 은 허용)
create or replace function public.guard_profile_plan() returns trigger
language plpgsql as $$
begin
  if new.plan_id is distinct from old.plan_id and auth.role() in ('authenticated', 'anon') then
    raise exception 'plan_id can only be changed by the server';
  end if;
  return new;
end $$;
create trigger profiles_guard_plan before update on public.profiles
  for each row execute function public.guard_profile_plan();

-- skill_runs.posted 외 컬럼을 사용자가 고치지 못하게 막는다
create or replace function public.guard_skill_run_update() returns trigger
language plpgsql as $$
begin
  if auth.role() in ('authenticated', 'anon') and (
       new.output is distinct from old.output or new.credits_used is distinct from old.credits_used
       or new.inputs is distinct from old.inputs or new.provider is distinct from old.provider
       or new.model is distinct from old.model or new.user_id is distinct from old.user_id
       or new.skill_id is distinct from old.skill_id) then
    raise exception 'only posted can be updated';
  end if;
  return new;
end $$;
create trigger skill_runs_guard before update on public.skill_runs
  for each row execute function public.guard_skill_run_update();

-- ───────────────────────── 크레딧 잔액
create or replace view public.credit_balances
with (security_invoker = true) as
  select user_id, coalesce(sum(delta), 0)::integer as balance
  from public.credit_ledger
  group by user_id;

-- 본인 잔액만 조회 (다른 사용자 id 를 넣어도 auth.uid() 기준. service role 은 임의 사용자 조회 가능)
create or replace function public.credit_balance(p_user uuid default null) returns integer
language sql stable security definer set search_path = public as $$
  select coalesce(sum(delta), 0)::integer
  from public.credit_ledger
  where user_id = case
    when auth.role() = 'service_role' then coalesce(p_user, auth.uid())
    else auth.uid()
  end;
$$;
revoke all on function public.credit_balance(uuid) from public, anon;
grant execute on function public.credit_balance(uuid) to authenticated, service_role;

-- 서버 전용: 크레딧 차감/적립 (잔액 부족 시 예외). Route Handler 가 service role 로 호출.
create or replace function public.apply_credits(p_user uuid, p_delta integer, p_reason text, p_ref text default null)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  bal integer;
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  select coalesce(sum(delta), 0) into bal from public.credit_ledger where user_id = p_user;
  if bal + p_delta < 0 then
    raise exception 'insufficient_credits' using errcode = 'P0001';
  end if;
  insert into public.credit_ledger (user_id, delta, reason, ref) values (p_user, p_delta, p_reason, p_ref);
  return bal + p_delta;
end $$;
revoke all on function public.apply_credits(uuid, integer, text, text) from public, anon, authenticated;
grant execute on function public.apply_credits(uuid, integer, text, text) to service_role;

-- ───────────────────────── 가입 시 프로필 + 무료 30 크레딧
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'nickname'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;

  insert into public.credit_ledger (user_id, delta, reason, ref)
  values (new.id, 30, 'signup_free', 'plan:free');

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
