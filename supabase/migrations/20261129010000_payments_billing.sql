-- 구독 자동결제(빌링) 스케줄러용 컬럼. 코드: v2/lib/payments/server.ts
-- 빌링키는 AES-256-GCM(BILLING_ENC_KEY)으로 암호화해 billing_key_encrypted 에 저장한다 (사용자 select 권한 없음).
alter table public.subscriptions
  add column if not exists cycle text not null default 'monthly' check (cycle in ('monthly', 'yearly')),
  add column if not exists retry_count integer not null default 0,
  add column if not exists past_due_since timestamptz,
  add column if not exists card_label text;

-- 사용자에게 보여도 되는 새 컬럼만 select 허용
grant select (cycle, card_label) on public.subscriptions to authenticated;

-- 스케줄러는 active + past_due(재시도) 를 모두 본다
drop index if exists public.subscriptions_due_idx;
create index if not exists subscriptions_due_idx on public.subscriptions (next_billing_at)
  where status in ('active', 'past_due');
