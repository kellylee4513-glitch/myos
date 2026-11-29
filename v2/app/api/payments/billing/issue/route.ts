import { NextResponse } from 'next/server';
import { issueBillingAndCharge } from '../../../../../lib/payments/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// POST {authKey, customerKey, planId, cycle} → 빌링키 발급(서버 보관, 응답에 없음) + 첫 결제
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { authKey?: string; customerKey?: string; planId?: string; cycle?: string };
  const res = await issueBillingAndCharge({ authKey: body.authKey ?? '', customerKey: body.customerKey ?? '', planId: body.planId ?? '', cycle: body.cycle });
  if (!res.ok) return NextResponse.json({ code: res.code, message: res.message }, { status: res.status });
  return NextResponse.json(res);
}
