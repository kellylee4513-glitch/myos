'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';
import { hasSupabase } from '../../lib/config';
import { getSupabaseBrowser } from '../../lib/supabase/client';

type OAuthProvider = 'kakao' | 'google';

export default function LoginPage() {
  const [busy, setBusy] = useState<OAuthProvider | null>(null);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState('');
  const [keyBusy, setKeyBusy] = useState(false);

  // 연결 키로 로그인 (?key=myai_...): Claude 연결 페이지의 "앱에 내 계정으로 들어가기" 버튼이 여기로 온다
  async function keyLogin(key: string) {
    const supabase = getSupabaseBrowser();
    if (!supabase) return;
    setKeyBusy(true); setError('');
    try {
      const r = await apiFetch('/api/key-login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error?.message ?? '로그인하지 못했어요.');
      const { error } = await supabase.auth.verifyOtp({ token_hash: j.token_hash, type: 'email' });
      if (error) throw new Error('로그인하지 못했어요. 잠시 후 다시 시도해 주세요.');
      window.location.replace(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/`);
    } catch (e) { setError((e as Error).message); setKeyBusy(false); }
  }
  useEffect(() => {
    const key = new URLSearchParams(window.location.search).get('key');
    if (key) { window.history.replaceState(null, '', window.location.pathname); keyLogin(key); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const redirect = () => {
    const next = new URLSearchParams(window.location.search).get('next') ?? '/';
    return process.env.NEXT_PUBLIC_API_BASE ? `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/` : `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
  };

  // 이메일 로그인 링크: 카카오·구글 설정 없이도 바로 쓸 수 있다
  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseBrowser();
    if (!supabase || !email.trim()) return;
    setError(''); setSent('');
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirect() } });
    if (error) setError('메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요.');
    else setSent(`${email.trim()}로 로그인 링크를 보냈어요. 메일의 링크를 누르면 바로 들어와요.`);
  }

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

        {keyBusy && <p role="status" style={{ margin: 0, color: 'var(--myai-accent)', fontSize: 14 }}>내 계정으로 들어가는 중…</p>}
        {hasSupabase ? (
          <>
            <button type="button" className="myai-button myai-primary button" disabled={busy !== null} onClick={() => signIn('kakao')}>
              {busy === 'kakao' ? '카카오로 이동 중…' : '카카오로 시작하기'}
            </button>
            <button type="button" className="myai-button button" disabled={busy !== null} onClick={() => signIn('google')}>
              {busy === 'google' ? 'Google로 이동 중…' : 'Google로 시작하기'}
            </button>
            <form onSubmit={sendLink} style={{ display: 'grid', gap: 8, marginTop: 4 }}>
              <label htmlFor="login-email" style={{ fontSize: 13, color: 'var(--myai-muted)' }}>또는 이메일로 로그인 링크 받기</label>
              <input id="login-email" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)}
                className="myai-inset" style={{ padding: '11px 12px', borderRadius: 12 }} />
              <button type="submit" className="myai-button button">로그인 링크 보내기</button>
            </form>
            {sent && <p role="status" style={{ margin: 0, color: 'var(--myai-mint)', fontSize: 13 }}>{sent}</p>}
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
