# Supabase Edge Function "api"

GitHub Pages(정적 화면)용 서버. Next.js `/api/*`와 같은 코드를 묶어서 Supabase에 올린다.

- 빌드: `npm run build:edge` → `edge/dist/api.js` (커밋한다)
- 배포: Supabase 함수 `api` 의 index.ts 가 jsDelivr 로 이 파일(커밋 고정)을 불러온다. 커밋 해시를 바꿔 다시 배포.
- 주소: `https://iamtsstikiorzyyuvzfd.supabase.co/functions/v1/api/...` (verify_jwt 끔, 함수 안에서 직접 인증)
- 로컬 확인: `node edge/node-harness.mjs` → http://localhost:3300/api
