import { NextResponse } from 'next/server';
import { createOrder, getSessionUserId, type OrderSpec } from '../../../../lib/payments/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// POST {kind:'credits'|'plan', planId?, cycle?, customerKey?} → {orderId, amount, orderName}
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Partial<OrderSpec> & { customerKey?: string };
  const userId = (await getSessionUserId()) ?? (isUuid(body.customerKey) ? body.customerKey! : null);
  const res = await createOrder({ kind: body.kind as OrderSpec['kind'], planId: body.planId, cycle: body.cycle }, userId);
  if (!res.ok) return NextResponse.json({ message: res.message }, { status: res.status });
  return NextResponse.json({ orderId: res.orderId, amount: res.amount, orderName: res.orderName });
}

function isUuid(v: unknown): v is string {
  return typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}
