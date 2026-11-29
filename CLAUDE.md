# MYAI OS

나를 학습하고, 내 업무 능력(스킬)을 저장하고, AI로 1인 사업을 성장시키는 개인 AI 운영체제.
모바일 = 개인 비서, PC = 사업 컨트롤타워. 같은 디자인 언어를 쓴다.

## 개발 순서
메인 대시보드(홈) → My Brain → My Skills → 스킬 피드백 → (이후) Workflow, Growth

## 현재 범위 (MVP = 1~3단계만)
1. **My Brain**: 브랜드·말투·고객·상품 정보 저장
2. **My Skills**: 반복 업무를 스킬(지시문 + 규칙)로 저장하고 버튼 하나로 재실행
3. **스킬 피드백**: 결과 평가 → 규칙 후보 제안 → 사용자가 승인한 규칙만 스킬에 반영

Workflow(자동화)와 Growth(성과 분석)는 MVP 이후. 요청 없이 먼저 만들지 않는다.

## 기술 스택
- Next.js (App Router) + TypeScript + Tailwind CSS
- Supabase: 인증, Postgres(RLS 필수), Storage
- Claude API: 서버(Route Handler)에서만 호출하고 키는 환경변수로 관리
- 배포: Vercel

## 디자인 규칙
- 딥블랙 배경 + 일렉트릭 퍼플 포인트, 반투명 유리 패널, 은은한 발광 효과, 둥근 카드
- 모바일 우선: 하단 탭(홈 / AI 에이전트 / 중앙 AI 오브 / 분석 / 설정)
- 홈은 기능 나열형 대시보드가 아니다. AI가 먼저 상황을 이해하고 오늘 할 일을 제안한다 (브리핑 → 오늘의 액션 → 성장 지표 → 최근 활동)
- 색상은 `tailwind.config`의 토큰으로만 쓰고, 컴포넌트에 하드코딩하지 않는다
- UI 문구는 한국어

## 작업 원칙
- 한 번에 한 모듈만 작업한다 (대시보드 / Brain / Skills / 피드백 / DB)
- 관련 파일만 읽는다. 매번 전체 프로젝트를 분석하지 않는다
- 모듈 구조: `app/(모듈)/`, `components/(모듈)/`, `lib/`, `supabase/migrations/`
- DB 변경은 항상 마이그레이션 파일로 남긴다
- 상세 기획: `docs/PLAN.md`
