'use client';
import { useCallback, useEffect, useState } from 'react';
import type { ContentTask } from '../../lib/types';

import { SAMPLE_TASKS, listTasks, updateTask } from '../../lib/repo';


// 작업 목록: lib/repo(Supabase 또는 이 브라우저 저장소)에서 읽고 쓴다.
export function useTasks() {
  const [tasks, setTasks] = useState<ContentTask[]>(SAMPLE_TASKS);
  const reload = useCallback(() => { listTasks().then(t => { if (t.length) setTasks(t); }).catch(() => {}); }, []);
  useEffect(() => { reload(); window.addEventListener('myai:data', reload); return () => window.removeEventListener('myai:data', reload); }, [reload]);
  const update = useCallback((id: string, patch: Partial<ContentTask>) => {
    setTasks(ts => ts.map(t => t.id === id ? { ...t, ...patch } : t));
    updateTask(id, patch).then(() => window.dispatchEvent(new Event('myai:data'))).catch(() => {});
  }, []);
  return { tasks, update, reload };
}
