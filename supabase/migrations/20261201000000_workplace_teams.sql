-- Workplace 3D 사무실: 사용자별 팀 방 (최대 8개, 방 자리는 고정 슬롯)
create table if not exists public.workplace_teams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 18),
  app text not null default 'MYAI' check (app in ('Claude', 'Higgsfield', 'MYAI')),
  status text not null default '대기' check (status in ('대기', '작업 중', '완료', '예약 대기')),
  note text not null default '' check (char_length(note) <= 80),
  slot text not null check (slot in ('left1','left2','left3','left4','right1','right2','right3','right4')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, slot)
);
create index if not exists workplace_teams_user_idx on public.workplace_teams (user_id);
create trigger workplace_teams_touch before update on public.workplace_teams
  for each row execute function public.touch_updated_at();

-- 서버에서도 8개 제한 (슬롯 unique 와 함께 이중 보호)
create or replace function public.guard_workplace_team_limit() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('workplace_teams:' || new.user_id::text));
  if (select count(*) from public.workplace_teams where user_id = new.user_id) >= 8 then
    raise exception '팀 방은 최대 8개예요' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger workplace_teams_limit before insert on public.workplace_teams
  for each row execute function public.guard_workplace_team_limit();

alter table public.workplace_teams enable row level security;
create policy workplace_teams_own on public.workplace_teams for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
