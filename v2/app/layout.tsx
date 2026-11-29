import type { Metadata } from 'next';
import '@xyflow/react/dist/style.css';
import './globals.css';

export const metadata: Metadata = { title: 'MYAI OS · 개인 작업 공간', description: '나를 기억하는 AI 작업 공간의 데모' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="ko"><body>{children}</body></html>;
}
