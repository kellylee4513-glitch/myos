import type { NextConfig } from 'next';

// GH_PAGES=1 이면 GitHub Pages 용 정적 사이트(out/)로 빌드한다. 서버 기능은 Supabase Edge Function(api)이 맡는다.
const pages = process.env.GH_PAGES === '1';
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  ...(pages ? { output: 'export' as const, basePath, trailingSlash: true, images: { unoptimized: true } } : {}),
};

export default config;
