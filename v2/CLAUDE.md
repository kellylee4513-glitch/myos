# MYAI OS 앱 (v2) 인수인계

## 실행
```bash
npm ci
npm run dev          # http://localhost:3000
npm run build && npm run typecheck
PW_CHROMIUM=/opt/pw-browsers/chromium npx playwright test   # 클라우드 환경. 로컬은 그냥 npx playwright test
```
키가 없어도 전부 **샘플 모드**로 동작한다 (AI 결과는 정해진 문구, 저장은 이 브라우저 `myai.v3.*`, 결제는 예시 완료 화면).

## 화면 (design/package-v5 시안을 그대로 옮김)
| 경로 | 파일 | 연결 |
|---|---|---|
| `/` 홈 | components/views/home.tsx | 정적 시안 |
| `/memory` 사업 기억 | components/views/memory.tsx + components/memory/brain-items.tsx | 기억 추가·끄기·삭제 (repo) |
| `/approval` 승인함 | components/approval/approval-view.tsx | 게시 승인·규칙 승인 (T03 시안 전 임시 디자인) |
| `/workplace` | components/workplace/* | 3D 사무실(office-3d.tsx, 팀 방 최대 8개 · workplace_teams)/조직도, 노션식 콘텐츠 보드·목록·캘린더, 승인→예약, 게시 기록 |
| `/skills` | components/skills/skills-view.tsx | 실행(/api/skills/run) → 게시 기록 → 피드백(/api/skills/feedback) → 규칙 승인 |
| `/growth`, `/explore` | components/views/*.tsx | 정적 시안 |
| `/pricing` | components/pricing/pricing-view.tsx | 요금제·결제창(토스 위젯)·크레딧 부족 창 |
| `/settings` | app/(main)/settings/page.tsx | 연동 상태 (T08 시안 전 임시) |
| `/login` | app/login/page.tsx | 카카오·구글 (Supabase) |

- 공통 틀: components/shell/shell.tsx (왼쪽 메뉴·상단·비서·모바일 하단 탭). 시안의 `data-info / data-prompt / data-assistant / data-filter` 동작을 여기서 처리한다.
- 스타일: app/styles/myai-glass.css, ext.css, office-w3d.css(3D 사무실) = 시안 CSS 원본 복사본. **시안을 고치면 두 곳(design/package-v5, v2/app/styles) 모두 반영.** (루트 CLAUDE.md의 Tailwind 토큰 규칙과 다름 — 시안 CSS를 그대로 쓰기 위한 결정)

## 데이터 · 서버
- lib/types.ts 공통 타입, lib/repo.ts 데이터 접근 (Supabase 로그인 시 DB, 아니면 localStorage)
- lib/ai/* Claude 호출 (서버 전용, 모델은 lib/ai/model.ts 한 곳)
- lib/payments/* 토스페이먼츠 (주문 서명·승인·빌링·크론)
- lib/mcp/* AI 앱 커넥터(원격 MCP · Claude·ChatGPT·기타): /api/mcp/<토큰>, 설정 화면에서 주소 발급 (docs/CONNECTOR.md)
- Supabase 프로젝트: `myai-os` (iamtsstikiorzyyuvzfd, 서울). 마이그레이션 5개 적용됨. 공개 주소·키는 v2/.env.local(커밋 안 함)
- supabase/migrations (루트) · 설정: docs/SETUP-SUPABASE.md, docs/SETUP-PAYMENTS.md

## 환경변수 (Vercel)
`ANTHROPIC_API_KEY` · `NEXT_PUBLIC_SUPABASE_URL` · `NEXT_PUBLIC_SUPABASE_ANON_KEY` · `SUPABASE_SERVICE_ROLE_KEY` · `NEXT_PUBLIC_TOSS_CLIENT_KEY` · `TOSS_SECRET_KEY` · `BILLING_ENC_KEY` · `CRON_SECRET`
