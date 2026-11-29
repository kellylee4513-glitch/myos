import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Workspace } from '../../components/workspace';
import { views, type View } from '../../lib/demo';

export const dynamicParams = false;

export function generateStaticParams() {
  return views.map(view => ({ view: view === 'home' ? [] : [view] }));
}

export default async function Page({ params }: { params: Promise<{ view?: string[] }> }) {
  const { view: segments } = await params;
  const view = (segments?.[0] || 'home') as View;
  if (!views.includes(view) || (segments?.length ?? 0) > 1) notFound();
  return <Suspense fallback={<main className="main" aria-busy="true">MYAI OS</main>}><Workspace key={view} view={view} /></Suspense>;
}
