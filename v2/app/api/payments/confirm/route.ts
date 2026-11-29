import { NextResponse } from 'next/server';
import { confirmPayment } from '../../../../lib/payments/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// POST {paymentKey, orderId, amount} → 토스 승인 + 금액 검증 + 크레딧/구독 반영
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { paymentKey?: string; orderId?: string; amount?: number | string };
  const res = await confirmPayment({ paymentKey: body.paymentKey ?? '', orderId: body.orderId ?? '', amount: Number(body.amount) });
  if (!res.ok) return NextResponse.json({ code: res.code, message: res.message }, { status: res.status });
  return NextResponse.json(res);
}
