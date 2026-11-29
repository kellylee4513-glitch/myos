'use client';
import { useEffect, useState } from 'react';
import { getCandidates, getCredits, getMode, listTasks } from '../../lib/repo';

export interface ShellData { approvals: number; credits: { balance: number; monthly: number; planName: string }; demo: boolean }
const PLAN_NAME: Record<string, string> = { free: '무료', starter: '스타터', pro: '프로' };
const FALLBACK: ShellData = { approvals: 2, credits: { balance: 18, monthly: 30, planName: '무료' }, demo: true };

// 승인 대기 수 · 크레딧 · 샘플 여부. 다른 화면에서 'myai:data' 이벤트를 보내면 다시 읽는다.
export function useShellData(): ShellData {
  const [data, setData] = useState<ShellData>(FALLBACK);
  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const [tasks, cands, credits, mode] = await Promise.all([listTasks(), getCandidates(undefined, 'pending'), getCredits(), getMode()]);
        if (!live) return;
        setData({
          approvals: tasks.filter(t => t.status === 'appr').length + cands.length,
          credits: { balance: credits.balance, monthly: credits.total, planName: PLAN_NAME[credits.planId] ?? credits.planId },
          demo: mode !== 'supabase',
        });
      } catch { /* 샘플 유지 */ }
    };
    load();
    window.addEventListener('myai:data', load);
    return () => { live = false; window.removeEventListener('myai:data', load); };
  }, []);
  return data;
}
