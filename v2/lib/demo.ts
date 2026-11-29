export const views = ['home','brain','skills','workflow','growth','knowledge','schedule','goals','settings'] as const;
export type View = typeof views[number];
export const skills = [
  { id: 'instagram', name: '인스타그램 콘텐츠 제작', detail: '개인브랜드 콘텐츠', status: '사용 가능', topic: '자격증 + 자기계발' },
  { id: 'ad', name: '상품 광고 대본 생성', detail: '상품 분석 → 15초 대본', status: '사용 가능', topic: '투운사 개념서' },
  { id: 'shorts', name: '유튜브 숏폼 기획', detail: '긴 영상 → 숏폼 기획서', status: '개선 필요', topic: '합격 루틴' },
  { id: 'blog', name: '블로그 글 작성', detail: '키워드 → 글 초안', status: '학습 중', topic: '시험 출제 비중' },
  { id: 'dm', name: '고객 DM 답장', detail: '문의 → 답장 초안', status: '사용 가능', topic: '상품 문의' },
];
export const tasks = ['구매자 후기 요청 DM 보내기','D-30 공부 루틴 릴스 만들기','PDF 미리보기 5페이지 정리','출제 비중 블로그 글 초안'];
export const memories = ['말투 · 친근한 존댓말','고객 · 평일 밤 9시 이후 공부','상품 · 기출 해설 PDF 준비 중','피하는 표현 · 무조건 합격'];
export const ideas = ['퇴근 후 1시간 합격 루틴','3과목 출제 비중 정리','합격자 인터뷰 시리즈','기출 해설 PDF 사전 알림'];
export const prompts = ['오늘 일정 알려줘','이번 주 콘텐츠 계획 짜줘','PDF 판매 늘릴 방법','내 브랜드 약점 알려줘'];
export const replies = [
  '오늘 샘플 일정은 오전 10시 원고 검토, 오후 2시 릴스 초안 작성입니다.',
  '이번 주 샘플 계획은 월요일 공부 루틴, 수요일 출제 비중, 금요일 합격 후기입니다.',
  '샘플 제안이에요. 구매자 후기와 PDF 미리보기를 상품 소개에 먼저 배치해 보세요.',
  '샘플 데이터에서는 문의보다 후기 수가 적어요. 후기 요청을 이번 주 액션에 추가해 보세요.',
];
export const stages = ['상품 분석','광고 기획','대본','이미지','게시물'];
export const RULE = '구매 안내는 마지막 한 줄에만 넣기';
export const LEGACY_RULE = '구매 유도는 마지막 한 줄';
/** 같은 입력으로 만든 기존 결과와 규칙 승인 후 예시 (샘플) */
export function sampleDrafts(skill: { id: string; topic: string; name: string }) {
  if (skill.id === 'instagram') return {
    before: ['시험 2주 전, 공부가 손에 안 잡히나요?', '투운사 3과목을 한 장씩 정리하는 방법을 알려드릴게요.', '지금 바로 요약 PDF를 구매하면', '오늘만 30% 할인된 가격에 받을 수 있어요!', '👉 지금 바로 구매하기!'],
    after: ['시험 2주 전, 공부가 손에 안 잡히나요?', '투운사 3과목을 한 장씩 정리하는 방법을 알려드릴게요.', '과목별로 핵심만 남기면 복습 시간이 절반으로 줄어요.'],
    last: '정리 노트는 프로필 링크의 요약 PDF에 담아 두었어요.',
  };
  return {
    before: [skill.topic + ', 어디서부터 시작할지 막막하신가요?', skill.name + ' 결과를 바로 정리해 드릴게요.', '지금 신청하면 특별 혜택을 드려요!', '👉 지금 바로 신청하기!'],
    after: [skill.topic + ', 어디서부터 시작할지 막막하신가요?', skill.name + ' 결과를 바로 정리해 드릴게요.', '핵심만 먼저 보고 필요한 부분을 골라 쓰세요.'],
    last: '자세한 자료는 프로필 링크에 모아 두었어요.',
  };
}
