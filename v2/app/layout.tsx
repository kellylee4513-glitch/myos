import type { Metadata, Viewport } from 'next';
import './styles/myai-glass.css';
import './styles/ext.css';
import './styles/office-w3d.css';

export const metadata: Metadata = {
  title: 'MYAI OS · 내 사업 성장 AI',
  description: '나를 기억하고, 내 업무를 스킬로 저장하고, AI 팀이 1인 사업을 키우는 운영체제',
  appleWebApp: { capable: true, title: 'MYAI OS', statusBarStyle: 'black-translucent' },
};
export const viewport: Viewport = { themeColor: '#07060a', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ko"><body className="myai-premium">{children}</body></html>;
}
