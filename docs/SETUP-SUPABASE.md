# Supabase 설정 (로그인 · DB)

환경변수가 없으면 앱은 샘플 데이터(브라우저 `myai.v3.*` 저장)로 동작한다. 아래를 마치면 실제 로그인과 DB를 쓴다.

## 1. 프로젝트 만들기
1. https://supabase.com → New project (리전: Northeast Asia (Seoul)).
2. Project Settings → API 에서 `Project URL`, `anon` 키, `service_role` 키를 확인한다.

## 2. 마이그레이션 실행
- 방법 A (CLI): 저장소 루트에서
  ```bash
  npx supabase login
  npx supabase link --project-ref <프로젝트 ref>
  npx supabase db push
  ```
- 방법 B: 대시보드 SQL Editor 에 `supabase/migrations/` 파일을 이름 순서대로 붙여 넣고 실행.

만들어지는 것: profiles, brain_items, skills, skill_rules, rule_candidates, skill_runs, content_tasks, plans(무료/스타터/프로 시드), subscriptions, credit_ledger, payments, `credit_balance()` 함수, `credit_balances` 뷰, 가입 시 프로필 + 무료 30 크레딧 트리거. 모든 테이블 RLS 적용.

## 3. 로그인 제공자 켜기 (Authentication → Sign In / Providers)
- 공통: Authentication → URL Configuration
  - Site URL: `https://<배포 도메인>`
  - Redirect URLs: `https://<배포 도메인>/auth/callback`, `http://localhost:3000/auth/callback`
- **Kakao**: developers.kakao.com → 앱 생성 → 카카오 로그인 활성화 → Redirect URI 에 `https://<프로젝트 ref>.supabase.co/auth/v1/callback` 등록 → 동의항목(닉네임, 프로필 사진, 이메일) 설정 → REST API 키를 Client ID, 보안 Client Secret 을 Secret 으로 Supabase Kakao 제공자에 입력.
- **Google**: Google Cloud Console → OAuth 클라이언트 ID(웹) → 승인된 리디렉션 URI 에 `https://<프로젝트 ref>.supabase.co/auth/v1/callback` → Client ID / Secret 을 Supabase Google 제공자에 입력.

## 4. Vercel 환경변수 (Project → Settings → Environment Variables)
| 이름 | 값 | 공개 여부 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL | 브라우저 공개 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon 키 | 브라우저 공개 (RLS로 보호) |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role 키 | **서버 전용, 절대 NEXT_PUBLIC 금지** |
| `ANTHROPIC_API_KEY` | Claude API 키 | 서버 전용 |
| `NEXT_PUBLIC_TOSS_CLIENT_KEY` | 토스 클라이언트 키 | 브라우저 공개 |

로컬 개발은 `v2/.env.local` 에 같은 이름으로 넣는다 (git 에 올리지 않는다). 변경 후 재배포.

## 참고
- 결제·구독·크레딧 기록(subscriptions, payments, credit_ledger)은 사용자 쓰기 권한이 없다. 서버에서 service role 로 `apply_credits(user, delta, reason, ref)` 를 호출한다.
- 로그인 화면: `/login`, 콜백: `/auth/callback`.
