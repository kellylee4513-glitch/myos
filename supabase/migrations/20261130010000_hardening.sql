-- Supabase 보안 점검(advisors) 반영
-- 1) 트리거 함수 search_path 고정
alter function public.touch_updated_at() set search_path = public;
alter function public.guard_profile_plan() set search_path = public;
alter function public.guard_skill_run_update() set search_path = public;
-- 2) 가입 트리거 함수는 API(rpc)로 직접 부를 수 없게 (트리거로는 계속 동작)
revoke execute on function public.handle_new_user() from public, anon, authenticated;
-- credit_balance 는 로그인 사용자가 자기 잔액을 보는 용도라 의도적으로 허용 (항상 auth.uid() 기준)
