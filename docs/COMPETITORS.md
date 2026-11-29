# 경쟁 앱 장점 분석 (공개 정보 기준, 2026-11)

공식 홈페이지·문서·가격 페이지, n8n 공개 문서만 사용. 비공개 코드 분석 없음.

## 앱별 가져올 장점
| 앱 | 가져올 장점 | 가격 |
|---|---|---|
| Mebot (mebot.ai) | 기억·프로필 완성도 대시보드, 기억별 공개 범위, AI가 배운 것의 출처 표시 | 비공개(대기자) |
| Mem (mem.ai) | 원클릭 빠른 기록, 음성·웹 클리퍼, 필요할 때 먼저 알려주는 Heads Up | 2027-01-15 서비스 종료 예정 |
| Relevance AI | 도구별 자동/승인 모드, 평문 에스컬레이션 규칙, Slack 승인, 템플릿으로 시작 | Enterprise 문의 |
| n8n (오픈소스) | 도구 실행 전 사람 승인(거절 사유가 AI에 전달), 여러 채널 승인, 실행 로그 | Cloud €20~/월, 셀프호스팅 무료 |
| SkillDrop | 카테고리·트렌딩·신규 탐색, 리더보드, 스킬 요청 게시판, 한 줄 설치 | 게시 무료 |
| Skillyo | 폼 입력으로 스킬 실행, 단계별 진행 표시, 기존 프롬프트 가져오기, 링크 공유 | 무료 + 크레딧 |
| Notion AI | 메모리를 직접 고치는 DB로 공개, About 페이지, 대화 중 지시문 갱신 | Plus $10, Business $20 |
| Baby AEGIS | 아침 브리핑, Action Approval Center, Idea Vault, Privacy Vault | Free / Pro $20 |
| ChatGPT·Claude | 저장 메모리 출처에서 바로 수정, 프로젝트별 메모리, 필요할 때만 불러오는 Skills | 플랜별 |

## MYAI OS에 가져올 장점 TOP 10
| # | 장점 (출처) | 영역 | 구현 |
|---|---|---|---|
| 1 | 아침 브리핑 (AEGIS, Mem) | 홈 | 어제 결과 + 오늘 할 일 3개 자동 요약 |
| 2 | Brain 완성도 미터 (Mebot) | My Brain | 브랜드·말투·고객·상품별 %와 빈 칸 채우기 유도 |
| 3 | 빠른 기록 (Mem) | 공통 | 중앙 구체 길게 누르기 → 텍스트·음성·링크를 Brain에 저장 |
| 4 | 출처 있는 수정 가능한 기억 (Notion, ChatGPT) | My Brain | 항목마다 출처·날짜, 수정·삭제·사용 안 함 |
| 5 | 폼 입력 실행 (Skillyo) | My Skills | 스킬 입력값을 폼으로, 버튼 하나로 재실행 |
| 6 | 규칙 승인 + 버전 기록 (Notion) | 스킬 피드백 | 승인한 규칙만 버전으로 기록 (V2에 일부 구현됨) |
| 7 | 템플릿 갤러리 + 가져오기 (SkillDrop, Skillyo) | My Skills | 1인 사업자 기본 스킬 10종, 프롬프트 붙여넣기 가져오기 |
| 8 | 단계별 진행 표시 (Skillyo) | Skills / Workflow | 실행 중 단계 체크리스트와 단계 결과 |
| 9 | 통합 승인 센터 (n8n, Relevance, AEGIS) | Workflow | 게시·발송 같은 위험 단계는 승인 필요, 한곳에서 처리 |
| 10 | 기억 사용 범위 토글 (Claude, Mebot) | 공통/설정 | 항목별 "모든 스킬 / 특정 스킬 / 끄기" |

## 제안 메뉴 구조
- 하단 탭: 홈 / AI 에이전트 / 중앙 구체 / 분석 / 설정
- 홈: 아침 브리핑 → 오늘의 액션 → 승인 대기 배지 → 성장 지표 → 최근 활동
- AI 에이전트: My Skills(내 스킬·템플릿·실행 기록), My Workflow, **승인 센터**(규칙 후보 + 워크플로 단계)
- 중앙 구체: 누르면 대화, 길게 누르면 빠른 기록
- 분석: My Growth (MVP 전에는 스킬 사용 횟수·평가 점수)
- 설정: My Brain(완성도 포함), 기억 관리(출처·범위·일시정지), 연동, 계정

출처: mebot.ai, get.mem.ai, relevanceai.com/approvals-escalations, docs.n8n.io/advanced-ai/human-in-the-loop-tools, skilldrop.ai, skillyo.ai, notion.com/help/view-your-notion-agent-memories, beeasyos.com, help.openai.com (Memory FAQ), support.claude.com (Skills)
