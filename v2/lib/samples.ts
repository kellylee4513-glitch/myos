// 샘플 데이터 (투운사 요약 PDF 판매자). 브라우저·서버 모두에서 쓴다.
import type { BrainItem, ContentTask, CreditInfo, RuleCandidate, Skill, SkillRule, TeamSlot, WorkplaceTeam } from './types';

const T0 = '2026-11-20T09:00:00.000Z';

export const SAMPLE_BRAIN: BrainItem[] = [
  { id: 'b-brand-1', kind: 'brand', text: '투자자산운용사(투운사) 합격을 돕는 요약 PDF 브랜드', source: '직접 입력', updatedAt: T0, enabled: true },
  { id: 'b-brand-2', kind: 'brand', text: '과장 없이, 책 내용 그대로 핵심만 정리한다', source: '직접 입력', updatedAt: T0, enabled: true },
  { id: 'b-tone-1', kind: 'tone', text: '친근한 존댓말, 짧은 문장', source: '블로그 글 3개에서 학습', updatedAt: T0, enabled: true },
  { id: 'b-tone-2', kind: 'tone', text: '피하는 표현: 무조건 합격, 100% 보장', source: '직접 입력', updatedAt: T0, enabled: true },
  { id: 'b-customer-1', kind: 'customer', text: '퇴근 후 평일 밤 9시 이후 공부하는 직장인 수험생', source: '구매자 DM 분석', updatedAt: T0, enabled: true },
  { id: 'b-product-1', kind: 'product', text: '투운사 3과목 요약 PDF · 19,900원 · 미리보기 5페이지', source: '상세페이지', updatedAt: T0, enabled: true },
  { id: 'b-product-2', kind: 'product', text: '기출 해설 PDF 준비 중 (사전 알림 받는 중)', source: '직접 입력', updatedAt: T0, enabled: true },
];

export const SAMPLE_SKILLS: Skill[] = [
  {
    id: 'blog', name: '네이버 블로그 글', description: '키워드 → 검색 유입용 블로그 글 초안', version: 4, credits: 5,
    fields: [
      { key: 'keyword', label: '검색 키워드', placeholder: '예: 투운사 출제 비중', value: '투운사 출제 비중' },
      { key: 'product', label: '연결할 상품', placeholder: '예: 투운사 3과목 요약 PDF', value: '투운사 3과목 요약 PDF' },
      { key: 'memo', label: '추가 메모', placeholder: '꼭 넣을 내용' },
    ],
  },
];

export const SAMPLE_RULES: SkillRule[] = [
  { id: 'r-blog-1', skillId: 'blog', text: '제목은 검색 키워드로 시작', version: 1, createdAt: T0 },
  { id: 'r-blog-2', skillId: 'blog', text: '첫 문장은 질문으로', version: 2, createdAt: T0 },
  { id: 'r-blog-3', skillId: 'blog', text: '책 내용 고정 · 수치 바꾸지 않기', version: 3, locked: true, createdAt: T0 },
  { id: 'r-blog-4', skillId: 'blog', text: '사진 위치 3곳 표시', version: 4, createdAt: T0 },
];

export const SAMPLE_CANDIDATES: RuleCandidate[] = [
  { id: 'c-blog-1', skillId: 'blog', feedback: '너무 광고 같아요', text: '구매 안내는 마지막 한 줄에만', reason: '본문 중간의 구매 유도 문장이 광고처럼 느껴진다는 피드백이 있었어요.', status: 'pending' },
];

export const SAMPLE_TASKS: ContentTask[] = [
  { id: 't-1', title: '블로그 "투운사 출제 비중"', skill: '네이버 블로그 글', channel: '블로그', status: 'appr', due: '금 28 · 09:00' },
  { id: 't-2', title: '후기 요청 DM 12명', skill: '후기 요청 DM', channel: 'DM', status: 'appr', due: '목 27 · 오늘' },
  { id: 't-3', title: '합격 후기 카드뉴스 5장', skill: '후기 카드뉴스', channel: '인스타', status: 'make', due: '토 29 · 12:00', progress: 68 },
  { id: 't-4', title: 'D-30 공부 브이로그', skill: '릴스 영상', channel: '인스타', status: 'idea', due: '트렌드 추천' },
  { id: 't-5', title: '상세페이지 첫 화면', skill: '상세페이지', channel: '스마트스토어', status: 'idea', due: '아이디어' },
  { id: 't-6', title: '릴스 "시험 2주 전"', skill: '릴스 영상', channel: '인스타', status: 'sched', due: '일 30 · 21:00' },
  { id: 't-7', title: '릴스 "퇴근 후 1시간"', skill: '릴스 영상', channel: '인스타', status: 'done', due: '화 25', posted: 'as_is' },
];

export const SAMPLE_CREDITS: CreditInfo = { balance: 18, total: 30, planId: 'free' };

// Workplace 3D 기본 팀 (zip office-data.js 그대로)
export const TEAM_LIMIT = 8;
export const TEAM_SLOTS: TeamSlot[] = ['left1', 'left2', 'right1', 'right2', 'left3', 'right3', 'left4', 'right4'];
export const SAMPLE_TEAMS: WorkplaceTeam[] = [
  { id: 'diagnosis', name: '진단팀', app: 'Claude', status: '완료', note: '성과·키워드 진단', slot: 'left1' },
  { id: 'planning', name: '기획팀', app: 'Claude', status: '완료', note: '투운사 PDF 홍보 콘티', slot: 'left2' },
  { id: 'production', name: '제작팀', app: 'Higgsfield', status: '작업 중', note: '블로그 초안과 릴스 대본 · 샘플 배정', slot: 'right1' },
  { id: 'publishing', name: '발행팀', app: 'MYAI', status: '예약 대기', note: '인스타·블로그 발행 예약', slot: 'right2' },
  { id: 'customer', name: '고객팀', app: 'MYAI', status: '대기', note: '후기 요청 DM 준비', slot: 'left3' },
];
