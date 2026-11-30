'use client';
// 화면 아래 잠깐 뜨는 알림 + 되돌리기 (약 6초)
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface ToastMsg { text: string; undo?: () => void }

export function useToast(ms = 6000) {
  const [toast, setToast] = useState<(ToastMsg & { key: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clear = useCallback(() => { if (timer.current) clearTimeout(timer.current); setToast(null); }, []);
  const show = useCallback((t: ToastMsg) => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ ...t, key: Date.now() });
    timer.current = setTimeout(() => setToast(null), ms);
  }, [ms]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return { toast, show, clear };
}

export function Toast({ toast, onClose }: { toast: (ToastMsg & { key: number }) | null; onClose: () => void }) {
  // 유리 패널(backdrop-filter) 안에서는 fixed 위치가 틀어지므로 body 에 붙인다
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <div className="x-toast-wrap" aria-live="polite" role="status">
      {toast && <div key={toast.key} className="x-toast myai-glass">
        <span>{toast.text}</span>
        {toast.undo && <button type="button" className="myai-button" onClick={() => { toast.undo?.(); onClose(); }}>되돌리기</button>}
        <button type="button" className="x-toast-x" aria-label="알림 닫기" onClick={onClose}>×</button>
      </div>}
    </div>,
    document.body,
  );
}
