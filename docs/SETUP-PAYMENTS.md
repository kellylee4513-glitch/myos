# 결제 설정 (토스페이먼츠 + Vercel)

키가 없으면 결제 화면은 예시 모드로 동작한다 (실제 결제 없음, `/pricing/success?demo=1`).

## 1. 토스페이먼츠 가입 · 테스트 키
1. https://www.tosspayments.com 에서 사업자 가입 → 개발자센터 로그인
2. **API 키** 메뉴에서 **결제위젯 연동 키**의 테스트 키 2개를 확인한다
   - 클라이언트 키 `test_gck_...` → `NEXT_PUBLIC_TOSS_CLIENT_KEY`
   - 시크릿 키 `test_gsk_...` → `TOSS_SECRET_KEY` (서버 전용, 절대 클라이언트·깃에 넣지 않기)
3. 테스트 키로는 실제 돈이 나가지 않는다. 실서비스는 계약 후 `live_` 키로 바꾼다.

## 2. 결제위젯 만들기 (상점관리자)
- 상점관리자 → 결제 UI 설정(결제위젯)에서 위젯을 먼저 만든다.
- 결제수단 UI는 variantKey `DEFAULT`, 약관 UI는 `AGREEMENT` 를 쓴다 (`components/pricing/toss-checkout.tsx`).
- 카드·토스페이·카카오페이·네이버페이를 켠다.

## 3. 구독(자동결제) = 빌링 별도 계약
- 빌링은 **별도 계약**이 필요하다. 계약 전에는 테스트 환경에서만 빌링키 발급이 된다.
- 빌링용 키가 따로 나오면 그 키를 같은 환경변수에 넣는다 (위젯 키와 다르면 담당자에게 확인).
- 토스는 빌링키 발급까지만 한다. 매달 결제는 우리 스케줄러(`/api/cron/billing`)가 한다.
  - 매일 03:10(KST) 결제일 도래분 결제 → 실패 시 past_due, 매일 재시도 → 3일 지나면 무료로 전환
  - 해지 예약(`cancel_at_period_end`)은 기간 끝에 무료로 전환

## 4. 환경변수
| 이름 | 용도 |
|---|---|
| `NEXT_PUBLIC_TOSS_CLIENT_KEY` | 결제위젯/빌링 클라이언트 키 |
| `TOSS_SECRET_KEY` | 서버 승인 API, 주문번호 서명 |
| `BILLING_ENC_KEY` | 빌링키 AES-256-GCM 암호화 키. `openssl rand -base64 32` 로 생성. 바꾸면 기존 빌링키를 못 읽으니 고정 |
| `CRON_SECRET` | 스케줄러 보호. `openssl rand -hex 32` |
| `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | 결제 기록·크레딧 적립·구독 저장 (없으면 결제만 되고 저장 안 됨) |

DB: `supabase/migrations/20261129000000_init.sql`, `20261129010000_payments_billing.sql` 을 먼저 적용한다.

## 5. Vercel
1. Project → Settings → Environment Variables 에 위 값을 넣는다 (Preview는 테스트 키, Production은 계약 후 라이브 키).
2. `v2/vercel.json` 의 cron(`10 18 * * *` UTC = 03:10 KST)이 배포 시 자동 등록된다. Vercel이 `CRON_SECRET`을 `Authorization: Bearer` 헤더로 보낸다.
3. 배포 후 테스트 카드로 크레딧 충전 → `/pricing/success` 에서 "결제가 완료됐어요" 확인.

## API
- `POST /api/payments/order` `{kind:'credits'|'plan', planId?, cycle?}` → `{orderId, amount, orderName}` (금액은 서버가 정함)
- `POST /api/payments/confirm` `{paymentKey, orderId, amount}` → 금액 검증 후 승인, 크레딧/플랜 반영
- `POST /api/payments/billing/issue` `{authKey, customerKey, planId, cycle}` → 빌링키 발급(응답에 없음) + 첫 결제
- `GET /api/cron/billing` (Bearer CRON_SECRET)
