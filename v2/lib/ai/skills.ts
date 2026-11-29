import type { Skill } from '../types';

// 스킬 정의. id는 URL·DB·API에서 같은 값을 쓴다.
export const SKILLS: Skill[] = [
  {
    id: 'blog',
    name: '네이버 블로그 글',
    description: '검색 키워드에 맞춘 네이버 블로그 글(제목 3안·본문·태그·사진 위치)을 씁니다.',
    version: 1,
    credits: 5,
    fields: [
      { key: 'topic', label: '시험·상품', placeholder: '예: 투자자산운용사 요약 PDF' },
      { key: 'keyword', label: '검색 키워드', placeholder: '예: 투운사 독학' },
      { key: 'goal', label: '글 목적', placeholder: '예: 요약 PDF 자연스럽게 소개' },
    ],
  },
  {
    id: 'reels',
    name: '릴스 대본·콘티',
    description: '한 줄 메시지를 장면별 대본과 화면 콘티로 만듭니다.',
    version: 1,
    credits: 3,
    fields: [
      { key: 'product', label: '상품', placeholder: '예: 투운사 요약 PDF' },
      { key: 'message', label: '한 줄 메시지', placeholder: '예: 두꺼운 책 대신 핵심만' },
      { key: 'length', label: '길이', placeholder: '예: 30초' },
    ],
  },
  {
    id: 'review-dm',
    name: '후기 요청 DM',
    description: '구매 고객에게 부담 없는 후기 요청 메시지를 씁니다.',
    version: 1,
    credits: 2,
    fields: [
      { key: 'product', label: '상품', placeholder: '예: 투운사 요약 PDF' },
      { key: 'customer', label: '고객 상황', placeholder: '예: 구매 후 1주, 시험 2주 전' },
      { key: 'benefit', label: '후기 혜택', placeholder: '예: 오답 노트 PDF 증정 (없으면 비워 두기)' },
    ],
  },
];

export function getSkill(id: string): Skill | undefined {
  return SKILLS.find((s) => s.id === id);
}
