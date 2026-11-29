// Claude 모델 설정은 이 파일 한 곳에서만 바꾼다. 서버 전용.
export const CLAUDE_MODEL = 'claude-opus-5-5';

// 거절(refusal) 시 서버 쪽 자동 대체 모델 사용 (beta).
export const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

export const MAX_TOKENS = {
  run: 8000, // 블로그 본문 포함 넉넉하게
  feedback: 2000, // 규칙 후보 하나
} as const;
