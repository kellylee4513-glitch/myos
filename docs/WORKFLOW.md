# 데스크톱 Claude(디자인) → 클라우드 Claude Code(개발) 연결 계획

## Context
디자인과 그림은 컴퓨터의 Claude 데스크톱 앱(Cowork + 컴퓨터 사용)이 옆의 ChatGPT를 조작해서 만든다.
코드는 이 클라우드 세션(Claude Code)이 만든다. 둘은 직접 대화할 수 없으므로,
**GitHub 저장소 `kellylee4513-glitch/myos`를 공용 우편함**으로 쓴다.
데스크톱 Claude가 결과물을 저장소에 올리면, 클라우드 Claude Code가 받아서 코드에 연결한다.

## 연결 방식: GitHub 저장소를 중간에 둔다
| 무엇 | 어디에 | 누가 올림 |
|---|---|---|
| 화면 시안 이미지 | `design/ref/<화면이름>.png` | 데스크톱 Claude |
| 그림(투명 PNG) | `design/assets/<이름>.png` | 데스크톱 Claude |
| 작업 지시서 | `docs/HANDOFF.md` (기존 양식) | 데스크톱 Claude |
| 코드 | `prototype/` → 이후 Next.js | 클라우드 Claude Code |

브랜치: `claude/myai-os-plan` (현재 작업 브랜치)

## 1회 준비 (본인)
1. 컴퓨터에 GitHub Desktop 설치 → `myos` 저장소 clone → 브랜치 `claude/myai-os-plan` 선택
2. Claude 데스크톱 앱: 컴퓨터 사용 스위치 ON, Cowork 대화에서 위 clone 폴더를 작업 폴더로 지정

## 데스크톱 Claude에게 붙여 넣을 명령 (매번)
```
너는 MYAI OS의 디자인 담당이야. 옆의 ChatGPT 창을 이용해서:
1. [화면 이름] 시안 1장과, 시안 속 그림을 글자·배경 없는 투명 PNG로 하나씩 만들어.
2. 시안 → design/ref/[화면이름].png, 그림 → design/assets/[이름].png 로 저장해.
3. docs/HANDOFF.md 양식대로 지시서를 채워 (화면/바꿀 것/바꾸지 말 것/버튼 동작/완료 기준, 수치는 숫자로).
4. GitHub Desktop으로 "design: [화면이름]" 메시지로 커밋하고 push 해.
```

## 클라우드 Claude Code에게 보낼 말 (매번, 한 줄)
`[화면이름] 올렸어. HANDOFF대로 연결해줘`
→ Claude Code: `git pull` → `docs/HANDOFF.md`와 `design/` 읽기 → 해당 화면만 코드 반영 → 시안과 비교 사진 1장 → 커밋·push

## 대안 (GitHub 설정이 어려우면)
데스크톱 Claude가 그림을 바탕화면 폴더에 저장 → 본인이 이 대화에 파일 첨부 → Claude Code가 `design/assets/`에 넣고 연결.

## 첫 실행 대상
메인 대시보드(모바일): 리본, 크리스털, 전구, 프로필 사진 4장 → `prototype/index.html`의 `hmRibbon()`(캔버스), `hmCrystal()`, `hmBulb()`, `.hm-face`를 그림 파일로 교체.

## Verification
- `git pull` 후 `design/assets/`에 4개 파일 확인
- `prototype/index.html`을 426×923(2배율)로 스크린샷 → 원본 `prototype/home-v0.webp`와 나란히 비교 사진 1장 전송
