'use client';
// MYAI 비서의 간단한 답변 (AI 키 없이도 내 데이터로 답한다). 실제 AI 대화는 Claude 커넥터에서.
import { addTask, getBrain, getCandidates, listTasks, saveBrainItem } from '../repo';
import type { BrainKind } from '../types';

export async function assistantReply(q: string): Promise<string> {
  const tasks = await listTasks();
  const appr = tasks.filter(t => t.status === 'appr');
  if (/할\s?일|오늘|뭐\s?해/.test(q)) {
    const todo = tasks.filter(t => t.status === 'appr' || t.status === 'make');
    if (!todo.length) return '오늘은 확인할 일이 없어요. 아이디어 하나를 스킬로 만들어 볼까요? (My Skills)';
    return `오늘 할 일 ${todo.length}개예요.\n` + todo.map((t, i) => `${i + 1}. ${t.title} · ${t.status === 'appr' ? '승인만 하면 돼요' : '만드는 중'}`).join('\n');
  }
  if (/계획|홍보|이번\s?주/.test(q)) {
    const plan = [
      { title: '검색 키워드 블로그 글 1개', skill: '네이버 블로그 글', channel: '블로그' },
      { title: '릴스 1개 ("퇴근 후 1시간" 시리즈)', skill: '릴스 대본·콘티', channel: '인스타' },
      { title: '구매자 후기 요청 DM', skill: '후기 요청 DM', channel: 'DM' },
    ];
    for (const p of plan) if (!tasks.some(t => t.title === p.title)) await addTask({ ...p, status: 'idea' });
    window.dispatchEvent(new Event('myai:data'));
    return '이번 주 홍보 계획 3개를 Workplace 아이디어 칸에 넣었어요.\n1. 블로그 글 1개 (검색 유입)\n2. 릴스 1개\n3. 후기 요청 DM\n각 카드에서 [만들기]를 누르면 스킬로 이어져요.';
  }
  if (/승인/.test(q)) {
    const c = await getCandidates(undefined, 'pending');
    return `승인 기다리는 게 ${appr.length + c.length}건이에요 (게시물 ${appr.length} · 규칙 ${c.length}). 승인함에서 한 번에 처리할 수 있어요.`;
  }
  if (/AI|도구|앱/.test(q)) return '영상이 부족하다는 진단이 있어서, AI 탐색에서 Higgsfield(15초 광고)와 CapCut(자막 편집)을 추천해요.';
  if (/기억|말투|고객/.test(q)) { const b = await getBrain(); return `사업 기억 ${b.length}개가 모든 결과물에 들어가요. 고객 정보가 가장 부족해요.`; }
  return '이건 아직 제가 직접 답하기 어려워요. 내 Claude에 MYAI를 연결하면(설정 → 내 Claude에 MYAI 연결) 사업 기억을 바탕으로 자유롭게 물어볼 수 있어요.';
}

const guess = (t: string): BrainKind => /고객|구매자|문의|수험생/.test(t) ? 'customer' : /말투|톤|표현/.test(t) ? 'tone' : /가격|원|PDF|상품|출시/.test(t) ? 'product' : 'brand';

export async function quickRecord(text: string) {
  const kind = guess(text);
  await saveBrainItem({ kind, text, source: '빠른 기록' });
  window.dispatchEvent(new Event('myai:data'));
  return ({ customer: '고객', tone: '말투', product: '상품', brand: '브랜드' } as const)[kind];
}
