# 남은 작업 카드 (토큰 절약용)

카드 하나 = 화면 하나 또는 기능 하나. **ChatGPT에는 아래 "공통 규칙" + 카드 1장만** 붙여 넣는다. 전체 프로젝트 설명은 보내지 않는다.

## 공통 규칙 (모든 ChatGPT 요청 맨 앞에 붙이기)
```
MYAI OS(1인 판매자용 AI 사업 OS) 화면 시안을 만들어줘.
- 딥블랙 배경 #07060a, 카드 #0d0b14, 포인트 일렉트릭 퍼플 #a77aff, 반투명 유리 카드, 얇은 은보라 상단 반사광, 둥근 모서리
- 왼쪽 메뉴: 오늘(홈·사업 기억·승인함) / 내 사업 공간(Workplace 파랑·Skills 로즈·Growth 초록) / 발견(AI 탐색) / 계정(설정)
- 오른쪽: MYAI 비서 패널 + 빠른 기록
- UI 글씨는 한국어, PC 1440×1000 한 장 + 모바일 390 한 장
- 그림(로봇·크리스털 등)은 글씨 없는 별도 이미지로 함께 줘
```

## 순서와 담당
| # | 카드 | 담당 | 상태 |
|---|---|---|---|
| T01 | [Workplace 사무실 그림](T01-workplace-office.md) | ChatGPT 그림 → Claude 배치 | 대기 |
| T02 | [My Skills 다듬기](T02-skills.md) | ChatGPT 시안 → Claude | 대기 |
| T03 | [승인함 화면](T03-approval.md) | ChatGPT 시안 → Claude | 없음 |
| T04 | [첫 3분 온보딩](T04-onboarding.md) | ChatGPT 시안 → Claude | 없음 |
| T05 | [요금제·결제·크레딧](T05-pricing.md) | Claude 초안 있음 → ChatGPT 다듬기 | 초안 |
| T06 | [AI 탐색: 새 도구 쉽게 풀어보기](T06-explore-newtools.md) | ChatGPT 시안 → Claude | 대기 |
| T07 | [My Growth 지표 교체](T07-growth.md) | ChatGPT 시안 → Claude | 대기 |
| T08 | [설정 화면](T08-settings.md) | ChatGPT 시안 → Claude | 없음 |
| D01~D06 | [개발 카드](D-dev.md) | Claude Code | 시안 확정 후 |

## Claude Code에 넘길 때
`docs/tasks/T0x-*.md 읽고, 첨부한 시안대로 design/package-v5에 반영해줘` 한 줄이면 된다.
