'use client';
import { useCallback, useEffect, useState } from 'react';
import { getBrain } from '../../lib/repo';
import type { BrainItem } from '../../lib/types';

// 사업 기억 목록. 'myai:data' 이벤트가 오면 다시 읽는다 (기억을 바꾼 쪽에서 이벤트를 보낸다).
export function useBrain(): { items: BrainItem[] | null; reload: () => void } {
  const [items, setItems] = useState<BrainItem[] | null>(null);
  const reload = useCallback(() => { getBrain().then(setItems).catch(() => {}); }, []);
  useEffect(() => { reload(); window.addEventListener('myai:data', reload); return () => window.removeEventListener('myai:data', reload); }, [reload]);
  return { items, reload };
}
