-- Claude 커넥터(원격 MCP) 연결용 토큰 + 커넥터에서 만든 실행 기록 허용
-- 토큰 원문은 저장하지 않고 sha256 해시만 저장한다. 원문은 만들 때 한 번만 사용자에게 보여준다.

create table if not exists public.mcp_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  token_hash text not null unique,
  label text not null default 'Claude',
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index if not exists mcp_tokens_user_idx on public.mcp_tokens (user_id);

alter table public.mcp_tokens enable row level security;
-- 사용자는 자기 토큰 목록을 보고 해지만 할 수 있다. 만들기·검증은 서버(service role)만.
create policy "mcp_tokens_select_own" on public.mcp_tokens for select using (user_id = auth.uid());
create policy "mcp_tokens_revoke_own" on public.mcp_tokens for update using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke insert, delete on public.mcp_tokens from authenticated, anon;
revoke update (token_hash, user_id, label, created_at, last_used_at) on public.mcp_tokens from authenticated;

-- 실행 기록 provider 에 'connector'(사용자의 Claude 구독으로 만든 결과) 추가
alter table public.skill_runs drop constraint if exists skill_runs_provider_check;
alter table public.skill_runs add constraint skill_runs_provider_check check (provider in ('anthropic', 'sample', 'connector'));
