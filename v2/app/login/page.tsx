'use client';

import Link from 'next/link';
import { useState } from 'react';
import { hasSupabase } from '../../lib/config';
import { getSupabaseBrowser } from '../../lib/supabase/client';

type OAuthProvider = 'kakao' | 'google';

export default function LoginPage() {
  const [busy, setBusy] = useState<OAuthProvider | null>(null);
  const [error, setError] = useState('');

  async function signIn(provider: OAuthProvider) {
    const supabase = getSupabaseBrowser();
    if (!supabase) return;
    setBusy(provider);
    setError('');
    const next = new URLSearchParams(window.location.search).get('next') ?? '/';
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: process.env.NEXT_PUBLIC_API_BASE ? `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/` : `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      setError('로그인을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.');
      setBusy(null);
    }
  }

  return (
    <main style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 16 }}>
      <section className="myai-glass panel" style={{ width: '100%', maxWidth: 380, padding: 28, borderRadius: 24, display: 'grid', gap: 14 }}>
        <div>
          <p className="eyebrow" style={{ margin: 0 }}>MYAI OS</p>
          <h1 style={{ margin: '6px 0 4px', fontSize: 24 }}>로그인</h1>
          <p style={{ margin: 0, color: 'var(--myai-muted)', fontSize: 14 }}>나를 기억하는 AI 작업 공간을 이어서 사용하세요.</p>
        </div>

        {hasSupabase ? (
          <>
            <button type="button" className="myai-button myai-primary button" disabled={busy !== null} onClick={() => signIn('kakao')}>
              {busy === 'kakao' ? '카카오로 이동 중…' : '카카오로 시작하기'}
            </button>
            <button type="button" className="myai-button button" disabled={busy !== null} onClick={() => signIn('google')}>
              {busy === 'google' ? 'Google로 이동 중…' : 'Google로 시작하기'}
            </button>
            {error && <p role="alert" style={{ margin: 0, color: '#f0b45e', fontSize: 13 }}>{error}</p>}
          </>
        ) : (
          <p role="status" style={{ margin: 0, color: 'var(--myai-muted)', fontSize: 14 }}>
            아직 로그인이 설정되지 않았어요. 지금은 샘플 데이터로 둘러볼 수 있어요.
          </p>
        )}

        <Link href="/" style={{ textAlign: 'center', color: 'var(--myai-accent)', fontSize: 14 }}>로그인 없이 둘러보기</Link>
      </section>
    </main>
  );
}
