# 내 AI에 MYAI 연결 (원격 MCP 커넥터 · Claude · ChatGPT · 기타)

사용자가 **자기 Claude 구독**으로 MYAI 스킬을 실행한다. 글은 사용자의 Claude가 쓰고(우리 AI 비용 0), 사업 기억·규칙·결과·피드백은 MYAI에 남는다.

## 사용자 연결 방법
1. MYAI → 설정 → "내 AI에 MYAI 연결" → **Claude에 바로 연결** (이름·주소가 채워진 Claude 커넥터 추가 창이 열림 → "추가")
2. 직접 넣을 때: "주소 직접 넣기" → 연결 주소 만들기 → Claude → 설정 → 커넥터 → 사용자 지정 커넥터 추가 → 붙여 넣기
3. Claude 채팅: "MYAI 블로그 글 스킬로 '투운사 출제 비중' 글 써 줘"

- 로그인 전에는 데모 주소(`/api/mcp/demo`, 샘플 읽기 전용)를 준다.
- Claude Free 요금제는 사용자 지정 커넥터 1개까지. Pro·Max 등은 여러 개.
- **ChatGPT:** 설정 → 앱(커넥터) → 고급 설정 → 개발자 모드 → 앱 만들기 → 같은 주소, 인증 없음. 개인 요금제는 읽기 전용(search·fetch·지시문 받기)일 수 있음. 메뉴 이름은 버전마다 다름.
- **기타:** Cursor·Claude Desktop·Gemini CLI 등 원격(Streamable HTTP) MCP 지원 앱에 같은 주소.

## 도구 (lib/mcp/server.ts)
| 도구 | 하는 일 | 쓰기 |
|---|---|---|
| get_business_memory | 사업 기억(사용 중 항목) | 읽기 |
| save_business_memory | AI가 이미 아는 사업 정보를 한 번에 사업 기억에 저장 (최대 20개, 중복 건너뜀, 데모는 저장 안 함) | 쓰기 |
| list_skills | 스킬 · 입력 칸 · 규칙 수 | 읽기 |
| prepare_skill_run | 사업 기억 + 승인된 규칙이 들어간 작성 지시문 | 읽기 |
| save_result | 결과를 실행 기록에 저장 (provider = connector, 크레딧 0) | 쓰기 |
| propose_rule | 피드백 → 규칙 **후보** 저장 (승인함에서 승인해야 반영) | 쓰기 |
| list_week_tasks / add_task | Workplace 작업 보기 · 아이디어 추가 | 읽기 / 쓰기 |
| search / fetch | ChatGPT 커넥터 형식 검색·가져오기 (사업 기억·스킬 규칙·작업) | 읽기 |

## 보안
- 주소 = `https://<앱>/api/mcp/<토큰>`. 토큰 원문은 저장하지 않고 sha256 해시만 `mcp_tokens`에 저장 (migration `20261130000000_mcp_connector.sql`).
- 주소가 곧 열쇠다. 유출되면 새 주소를 만들고 이전 것은 해지(revoked_at)한다. (해지 버튼은 다음 작업)
- 규칙은 커넥터에서 바로 바뀌지 않는다. 항상 대표님 승인 후 반영.
- 다음 단계: 주소 토큰 대신 OAuth 로그인(Claude가 지원)으로 바꾸기.

## 배포 (GitHub Pages + Supabase)
- 화면: https://kellylee4513-glitch.github.io/myos/ (gh-pages 브랜치, `.github/workflows/pages.yml`이 push마다 자동 배포)
- 서버: Supabase Edge Function `api` (https://iamtsstikiorzyyuvzfd.supabase.co/functions/v1/api) — 스킬 실행·피드백, 연결 주소 발급, MCP
- 데모 연결 주소: https://iamtsstikiorzyyuvzfd.supabase.co/functions/v1/api/mcp/demo
