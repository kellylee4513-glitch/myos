export const dynamic = 'force-static';
import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'MYAI OS',
    short_name: 'MYAI',
    description: '나를 기억하는 AI 작업 공간',
    start_url: '/',
    display: 'standalone',
    background_color: '#07060a',
    theme_color: '#07060a',
    lang: 'ko',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
