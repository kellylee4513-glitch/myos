import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { chargeDueSubscriptions, hasSupabaseAdmin, hasTossServer } from '../../../../lib/payments/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Vercel Cron (매일 03:10 KST). Authorization: Bearer ${CRON_SECRET} 필수.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ message: 'CRON_SECRET이 설정되지 않았어요.' }, { status: 501 });
  const got = Buffer.from(req.headers.get('authorization') ?? '');
  const want = Buffer.from(`Bearer ${secret}`);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return NextResponse.json({ message: '권한이 없어요.' }, { status: 401 });
  if (!hasTossServer() || !hasSupabaseAdmin()) return NextResponse.json({ message: '결제 또는 데이터베이스 키가 설정되지 않았어요.' }, { status: 501 });
  const summary = await chargeDueSubscriptions();
  return NextResponse.json(summary);
}
