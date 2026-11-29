'use client';

import { ArrowDown, Check, Clock3, MessageCircle, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { RULE } from '../lib/demo';

export type ApprovalState = 'pending' | 'held' | 'approved';

/** 규칙 승인 패널: 사용자 피드백 → 제안 규칙 → 보류 / 승인하고 적용 */
export function RuleApproval({ state, onHold, onApprove, onChat, className = '' }: { state: ApprovalState; onHold: () => void; onApprove: () => void; onChat?: () => void; className?: string }) {
  const status = { pending: '지금 승인 대기 중이에요.', held: '보류했어요. 활성 규칙은 그대로예요.', approved: '승인됨 · 이 스킬 · 다음 실행부터 적용돼요.' }[state];
  return <section className={'panel approval ' + className} aria-label="규칙 승인">
    <header className="approval-head"><ShieldCheck size={24} /><div><h2>규칙 승인</h2><p>검토 결과를 바탕으로 새로운 규칙을 승인할까요?</p></div></header>
    <div className="approval-box"><strong><UserRound size={16} /> 사용자 피드백</strong><p className="approval-quote">너무 광고 같아요</p></div>
    <ArrowDown size={18} className="approval-arrow" aria-hidden="true" />
    <div className="approval-box"><strong><Sparkles size={16} /> 제안된 규칙</strong><p className="approval-rule">{RULE}</p><small>적용 범위 · 이 스킬 · 다음 실행부터</small></div>
    <div className="approval-actions">
      <button type="button" className="button" onClick={onHold} disabled={state === 'approved'}>보류</button>
      <button type="button" className="button primary" onClick={onApprove} disabled={state === 'approved'}><Check size={16} /> {state === 'approved' ? '적용됨' : '승인하고 적용'}</button>
    </div>
    <p className={'approval-status ' + state} aria-live="polite"><Clock3 size={15} /> {status}</p>
    {onChat && <button type="button" className="quiet approval-chat" onClick={onChat}><MessageCircle size={13} /> 스킬 도우미와 대화</button>}
  </section>;
}
