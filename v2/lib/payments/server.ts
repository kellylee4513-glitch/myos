// 서버 전용 결제 로직. Route Handler와 서버 페이지에서만 import 한다 (비밀 키 사용).
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { PlanId } from '../types';
import {
  CREDIT_ORDER_NAME, CREDIT_PACK, addCycle, getPlan, planChargeAmount, planOrderName,
  type BillingCycle, type OrderKind,
} from './plans';

const TOSS_API = 'https://api.tosspayments.com';
const PAST_DUE_GRACE_MS = 3 * 24 * 60 * 60 * 1000;

// ───────── 환경 ─────────
export const tossSecretKey = () => process.env.TOSS_SECRET_KEY || '';
export const hasTossServer = () => Boolean(process.env.TOSS_SECRET_KEY);
const supabaseUrl = () => process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '';
export const hasSupabaseAdmin = () => Boolean(supabaseUrl() && process.env.SUPABASE_SERVICE_ROLE_KEY);

export const NO_TOSS_MESSAGE = '결제 키가 아직 설정되지 않았어요. 관리자에게 토스페이먼츠 키 설정을 요청해 주세요.';

let adminClient: SupabaseClient | null = null;
/** 서비스 롤 클라이언트(RLS 우회). env가 없으면 null. 필요할 때만 로드한다. */
export async function getAdmin(): Promise<SupabaseClient | null> {
  if (!hasSupabaseAdmin()) return null;
  if (!adminClient) {
    const { createClient } = await import('@supabase/supabase-js');
    adminClient = createClient(supabaseUrl(), process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return adminClient;
}

/** 로그인한 사용자 id (Supabase 세션 쿠키). 설정이 없거나 비로그인이면 null. */
export async function getSessionUserId(): Promise<string | null> {
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl() || !anon) return null;
  try {
    const [{ createServerClient }, { cookies }] = await Promise.all([import('@supabase/ssr'), import('next/headers')]);
    const store = await cookies();
    const sb = createServerClient(supabaseUrl(), anon, {
      cookies: { getAll: () => store.getAll(), setAll: () => {} },
    });
    const { data } = await sb.auth.getUser();
    return data.user?.id ?? null;
  } catch {
    return null;
  }
}

// ───────── 주문 명세 + 서명 주문번호 ─────────
export interface OrderSpec { kind: OrderKind; planId?: PlanId; cycle?: BillingCycle }
export interface PricedOrder { kind: OrderKind; planId?: PlanId; cycle?: BillingCycle; amount: number; orderName: string; credits: number }

/** 주문 종류에서 금액·주문명·지급 크레딧을 서버 기준으로 계산한다. 클라이언트 금액은 믿지 않는다. */
export function priceOrder(spec: OrderSpec): PricedOrder | null {
  if (spec.kind === 'credits') return { kind: 'credits', amount: CREDIT_PACK.amount, orderName: CREDIT_ORDER_NAME, credits: CREDIT_PACK.credits };
  if (spec.kind !== 'plan') return null;
  const plan = getPlan(spec.planId);
  const cycle: BillingCycle = spec.cycle === 'yearly' ? 'yearly' : 'monthly';
  if (!plan || plan.id === 'free') return null;
  return {
    kind: 'plan', planId: plan.id, cycle,
    amount: planChargeAmount(plan, cycle),
    orderName: planOrderName(plan, cycle),
    credits: cycle === 'yearly' ? plan.credits * 12 : plan.credits,
  };
}

const KIND_CODE: Record<OrderKind, string> = { credits: 'c', plan: 'p' };
const PLAN_CODE: Record<PlanId, string> = { free: 'f', starter: 's', pro: 'p' };
const CYCLE_CODE: Record<BillingCycle, string> = { monthly: 'm', yearly: 'y' };
const invert = <T extends string>(o: Record<T, string>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k])) as Record<string, T>;

function hmac(data: string): string {
  return createHmac('sha256', tossSecretKey()).update(data).digest('hex').slice(0, 20);
}

/**
 * 금액과 주문 종류를 담은 HMAC 서명 주문번호. DB 없이도 승인 시 금액 위변조를 검증할 수 있다.
 * 형식: {k}{p}{c}-{금액36진}-{랜덤}-{서명}  (토스 규칙 6~64자, 영문·숫자·-)
 */
export function signOrderId(order: PricedOrder): string {
  const head = `${KIND_CODE[order.kind]}${order.planId ? PLAN_CODE[order.planId] : 'x'}${order.cycle ? CYCLE_CODE[order.cycle] : 'x'}`;
  const body = `${head}-${order.amount.toString(36)}-${randomBytes(6).toString('hex')}`;
  return `${body}-${hmac(body)}`;
}

/** 서명이 맞으면 서버 기준 주문 정보를 돌려준다. */
export function verifyOrderId(orderId: string): PricedOrder | null {
  const m = /^([cp])([fspx])([myx])-([0-9a-z]+)-([0-9a-f]{12})-([0-9a-f]{20})$/.exec(orderId);
  if (!m || !hasTossServer()) return null;
  const body = orderId.slice(0, orderId.lastIndexOf('-'));
  const a = Buffer.from(hmac(body)), b = Buffer.from(m[6]);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const kind = invert(KIND_CODE)[m[1]];
  const spec: OrderSpec = { kind, planId: m[2] === 'x' ? undefined : invert(PLAN_CODE)[m[2]], cycle: m[3] === 'x' ? undefined : invert(CYCLE_CODE)[m[3]] };
  const priced = priceOrder(spec);
  if (!priced || priced.amount !== parseInt(m[4], 36)) return null;
  return priced;
}

// ───────── 빌링키 암호화 (AES-256-GCM) ─────────
function encKey(): Buffer | null {
  const raw = process.env.BILLING_ENC_KEY;
  if (!raw) return null;
  const b64 = Buffer.from(raw, 'base64');
  return b64.length === 32 ? b64 : createHash('sha256').update(raw).digest();
}

export function encryptBillingKey(plain: string): string {
  const key = encKey();
  if (!key) throw new Error('BILLING_ENC_KEY missing');
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return ['v1', iv.toString('base64'), c.getAuthTag().toString('base64'), ct.toString('base64')].join(':');
}

export function decryptBillingKey(stored: string): string {
  const key = encKey();
  if (!key) throw new Error('BILLING_ENC_KEY missing');
  const [v, iv, tag, ct] = stored.split(':');
  if (v !== 'v1') throw new Error('unknown billing key format');
  const d = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
  d.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([d.update(Buffer.from(ct, 'base64')), d.final()]).toString('utf8');
}

// ───────── 토스 API ─────────
interface TossError { code?: string; message?: string }
type TossResult<T> = { ok: true; data: T } | { ok: false; status: number; code: string; message: string };

async function toss<T>(path: string, body: unknown, idempotencyKey?: string): Promise<TossResult<T>> {
  const headers: Record<string, string> = {
    Authorization: `Basic ${Buffer.from(`${tossSecretKey()}:`).toString('base64')}`,
    'Content-Type': 'application/json',
  };
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  try {
    const res = await fetch(`${TOSS_API}${path}`, { method: 'POST', headers, body: JSON.stringify(body), cache: 'no-store' });
    const json = (await res.json().catch(() => ({}))) as T & TossError;
    if (!res.ok) return { ok: false, status: res.status, code: json.code || 'TOSS_ERROR', message: json.message || '결제 처리 중 문제가 생겼어요.' };
    return { ok: true, data: json };
  } catch {
    return { ok: false, status: 502, code: 'NETWORK_ERROR', message: '결제 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.' };
  }
}

interface TossPayment { paymentKey: string; orderId: string; orderName: string; totalAmount: number; status: string; approvedAt?: string; receipt?: { url?: string } }

// ───────── 지급 (크레딧·구독) ─────────
// 스키마: supabase/migrations/20261129000000_init.sql (+ 20261129010000_payments_billing.sql)
const LIVE_STATUSES = ['trialing', 'active', 'past_due'];
const paymentKind = (k: OrderKind) => (k === 'credits' ? 'topup' : 'subscription');
const paymentRaw = (o: PricedOrder, extra: Record<string, unknown> = {}) => ({ planId: o.planId ?? null, cycle: o.cycle ?? null, orderName: o.orderName, credits: o.credits, ...extra });

async function insertPayment(sb: SupabaseClient, orderId: string, userId: string, o: PricedOrder) {
  return sb.from('payments').insert({ order_id: orderId, user_id: userId, amount: o.amount, status: 'ready', kind: paymentKind(o.kind), raw: paymentRaw(o) });
}

async function markPayment(sb: SupabaseClient, orderId: string, o: PricedOrder, status: 'done' | 'failed', extra: { paymentKey?: string; approvedAt?: string; failCode?: string }) {
  await sb.from('payments').update({
    status, ...(extra.paymentKey ? { payment_key: extra.paymentKey } : {}),
    raw: paymentRaw(o, { approvedAt: extra.approvedAt ?? null, failCode: extra.failCode ?? null }),
  }).eq('order_id', orderId);
}

async function grantCredits(sb: SupabaseClient, userId: string, delta: number, reason: string, ref: string) {
  const { error } = await sb.rpc('apply_credits', { p_user: userId, p_delta: delta, p_reason: reason, p_ref: ref });
  if (error) await sb.from('credit_ledger').insert({ user_id: userId, delta, reason, ref });
}

async function activatePlan(sb: SupabaseClient, userId: string, planId: PlanId, cycle: BillingCycle, extra: Record<string, unknown> = {}) {
  const now = new Date();
  const row = {
    plan_id: planId, cycle, status: 'active', next_billing_at: addCycle(now, cycle).toISOString(),
    cancel_at_period_end: false, retry_count: 0, past_due_since: null, ...extra,
  };
  const { data: live } = await sb.from('subscriptions').select('id').eq('user_id', userId).in('status', LIVE_STATUSES).limit(1).maybeSingle();
  if (live) await sb.from('subscriptions').update(row).eq('id', live.id);
  else await sb.from('subscriptions').insert({ user_id: userId, ...row });
  await sb.from('profiles').update({ plan_id: planId }).eq('id', userId);
}

async function downgradeToFree(sb: SupabaseClient, subId: string, userId: string, status: 'canceled' | 'expired') {
  await sb.from('subscriptions').update({ status, billing_key_encrypted: null, retry_count: 0 }).eq('id', subId);
  await sb.from('profiles').update({ plan_id: 'free' }).eq('id', userId);
}

// ───────── 주문 생성 ─────────
export type ApiFail = { ok: false; status: number; code?: string; message: string };

export async function createOrder(spec: OrderSpec, userId: string | null): Promise<({ ok: true; orderId: string } & PricedOrder) | ApiFail> {
  if (!hasTossServer()) return { ok: false, status: 501, message: NO_TOSS_MESSAGE };
  const priced = priceOrder(spec);
  if (!priced) return { ok: false, status: 400, message: '주문 정보가 올바르지 않아요.' };
  const orderId = signOrderId(priced);
  const sb = await getAdmin();
  if (sb) {
    if (!userId) return { ok: false, status: 401, message: '로그인 후 결제할 수 있어요.' };
    const { error } = await insertPayment(sb, orderId, userId, priced);
    if (error) return { ok: false, status: 500, message: '주문을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.' };
  }
  return { ok: true, orderId, ...priced };
}

// ───────── 단건 결제 승인 ─────────
export type ConfirmOk = { ok: true; orderId: string; orderName: string; amount: number; kind: OrderKind; planId?: PlanId; credits: number; persisted: boolean; receiptUrl?: string };

export async function confirmPayment(input: { paymentKey: string; orderId: string; amount: number }): Promise<ConfirmOk | ApiFail> {
  if (!hasTossServer()) return { ok: false, status: 501, message: NO_TOSS_MESSAGE };
  const { paymentKey, orderId } = input;
  const amount = Number(input.amount);
  if (!paymentKey || !orderId || !Number.isFinite(amount)) return { ok: false, status: 400, message: '결제 정보가 부족해요.' };

  const order = verifyOrderId(orderId);
  if (!order) return { ok: false, status: 400, code: 'INVALID_ORDER', message: '주문번호를 확인할 수 없어요.' };
  if (order.amount !== amount) return { ok: false, status: 400, code: 'AMOUNT_MISMATCH', message: '결제 금액이 주문 금액과 달라요. 결제를 진행하지 않았어요.' };

  const sb = await getAdmin();
  let userId: string | null = null;
  if (sb) {
    const { data: row } = await sb.from('payments').select('user_id, amount, status').eq('order_id', orderId).maybeSingle();
    if (!row) return { ok: false, status: 404, code: 'ORDER_NOT_FOUND', message: '주문을 찾을 수 없어요.' };
    if (row.amount !== amount) return { ok: false, status: 400, code: 'AMOUNT_MISMATCH', message: '결제 금액이 주문 금액과 달라요. 결제를 진행하지 않았어요.' };
    if (row.status === 'done') return { ok: true, orderId, orderName: order.orderName, amount, kind: order.kind, planId: order.planId, credits: order.credits, persisted: true };
    userId = row.user_id as string;
  }

  const res = await toss<TossPayment>('/v1/payments/confirm', { paymentKey, orderId, amount }, orderId);
  if (!res.ok) {
    if (sb) await markPayment(sb, orderId, order, 'failed', { failCode: res.code });
    return res;
  }

  if (sb && userId) {
    await markPayment(sb, orderId, order, 'done', { paymentKey, approvedAt: res.data.approvedAt });
    if (order.kind === 'credits') await grantCredits(sb, userId, order.credits, 'credit_pack', orderId);
    else if (order.planId && order.cycle) {
      await activatePlan(sb, userId, order.planId, order.cycle);
      await grantCredits(sb, userId, order.credits, `plan_${order.planId}`, orderId);
    }
  }
  return { ok: true, orderId, orderName: order.orderName, amount, kind: order.kind, planId: order.planId, credits: order.credits, persisted: Boolean(sb && userId), receiptUrl: res.data.receipt?.url };
}

// ───────── 빌링(구독) ─────────
async function chargeBilling(billingKey: string, customerKey: string, order: PricedOrder, orderId: string) {
  let res = await toss<TossPayment>(`/v1/billing/${encodeURIComponent(billingKey)}`, { customerKey, amount: order.amount, orderId, orderName: order.orderName }, orderId);
  // 네트워크·서버 오류는 같은 멱등 키로 한 번 더 시도
  if (!res.ok && res.status >= 500) res = await toss<TossPayment>(`/v1/billing/${encodeURIComponent(billingKey)}`, { customerKey, amount: order.amount, orderId, orderName: order.orderName }, orderId);
  return res;
}

export type BillingOk = { ok: true; orderId: string; orderName: string; amount: number; planId: PlanId; cycle: BillingCycle; credits: number; persisted: boolean; cardLabel?: string };

/** authKey → 빌링키 발급 → 첫 결제 → 구독 활성화. 빌링키는 암호화해 저장하고 응답에 넣지 않는다. */
export async function issueBillingAndCharge(input: { authKey: string; customerKey: string; planId: string; cycle?: string }): Promise<BillingOk | ApiFail> {
  if (!hasTossServer()) return { ok: false, status: 501, message: NO_TOSS_MESSAGE };
  const { authKey, customerKey } = input;
  const order = priceOrder({ kind: 'plan', planId: input.planId as PlanId, cycle: input.cycle === 'yearly' ? 'yearly' : 'monthly' });
  if (!authKey || !customerKey || !order || !order.planId || !order.cycle) return { ok: false, status: 400, message: '구독 정보가 올바르지 않아요.' };

  const sb = await getAdmin();
  if (sb) {
    if (!process.env.BILLING_ENC_KEY) return { ok: false, status: 501, message: '자동결제 암호화 키가 설정되지 않았어요. 관리자에게 문의해 주세요.' };
    const sessionUser = await getSessionUserId();
    if (sessionUser && sessionUser !== customerKey) return { ok: false, status: 403, message: '로그인한 계정과 결제 계정이 달라요.' };
  }

  const issued = await toss<{ billingKey: string; customerKey: string; cardCompany?: string; cardNumber?: string; card?: { number?: string; issuerCode?: string } }>(
    '/v1/billing/authorizations/issue', { authKey, customerKey });
  if (!issued.ok) return issued;
  const billingKey = issued.data.billingKey;
  const cardLabel = issued.data.cardCompany ? `${issued.data.cardCompany} ${issued.data.cardNumber ?? ''}`.trim() : issued.data.card?.number;

  const orderId = signOrderId(order);
  const userId = sb ? customerKey : null;
  if (sb && userId) {
    const { error } = await insertPayment(sb, orderId, userId, order);
    if (error) return { ok: false, status: 500, message: '주문을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.' };
  }

  const charged = await chargeBilling(billingKey, customerKey, order, orderId);
  if (!charged.ok) {
    if (sb) await markPayment(sb, orderId, order, 'failed', { failCode: charged.code });
    return charged;
  }

  if (sb && userId) {
    await markPayment(sb, orderId, order, 'done', { paymentKey: charged.data.paymentKey, approvedAt: charged.data.approvedAt });
    await activatePlan(sb, userId, order.planId, order.cycle, { customer_key: customerKey, billing_key_encrypted: encryptBillingKey(billingKey), card_label: cardLabel ?? null });
    await grantCredits(sb, userId, order.credits, `plan_${order.planId}`, orderId);
  }
  return { ok: true, orderId, orderName: order.orderName, amount: order.amount, planId: order.planId, cycle: order.cycle, credits: order.credits, persisted: Boolean(sb && userId), cardLabel };
}

interface SubscriptionRow {
  id: string; user_id: string; plan_id: PlanId; cycle: BillingCycle | null; status: string; customer_key: string | null;
  billing_key_encrypted: string | null; next_billing_at: string; cancel_at_period_end: boolean; retry_count: number | null; past_due_since: string | null;
}

export interface CronSummary { checked: number; charged: number; failed: number; downgraded: number; errors: string[] }

/**
 * 결제일이 된 구독을 결제한다(매일 1회).
 * 실패 → past_due, 다음 날 다시 시도. 첫 실패부터 3일이 지나도 실패하면 무료로 전환.
 * 해지 예약(cancel_at_period_end)은 기간이 끝나는 날 무료로 전환.
 */
export async function chargeDueSubscriptions(now = new Date()): Promise<CronSummary> {
  const summary: CronSummary = { checked: 0, charged: 0, failed: 0, downgraded: 0, errors: [] };
  const sb = await getAdmin();
  if (!sb || !hasTossServer()) { summary.errors.push('supabase admin 또는 TOSS_SECRET_KEY 미설정'); return summary; }

  const { data, error } = await sb.from('subscriptions')
    .select('id, user_id, plan_id, cycle, status, customer_key, billing_key_encrypted, next_billing_at, cancel_at_period_end, retry_count, past_due_since')
    .in('status', ['active', 'past_due'])
    .neq('plan_id', 'free')
    .lte('next_billing_at', now.toISOString())
    .limit(500);
  if (error) { summary.errors.push(error.message); return summary; }

  for (const sub of (data ?? []) as SubscriptionRow[]) {
    summary.checked++;
    try {
      if (sub.cancel_at_period_end || !sub.billing_key_encrypted || !sub.customer_key) {
        await downgradeToFree(sb, sub.id, sub.user_id, 'expired');
        summary.downgraded++;
        continue;
      }
      const cycle: BillingCycle = sub.cycle === 'yearly' ? 'yearly' : 'monthly';
      const order = priceOrder({ kind: 'plan', planId: sub.plan_id, cycle });
      if (!order || !order.planId) { await downgradeToFree(sb, sub.id, sub.user_id, 'expired'); summary.downgraded++; continue; }

      const orderId = signOrderId(order);
      await insertPayment(sb, orderId, sub.user_id, order);
      const res = await chargeBilling(decryptBillingKey(sub.billing_key_encrypted), sub.customer_key, order, orderId);

      if (res.ok) {
        await markPayment(sb, orderId, order, 'done', { paymentKey: res.data.paymentKey, approvedAt: res.data.approvedAt });
        await sb.from('subscriptions').update({
          status: 'active', retry_count: 0, past_due_since: null,
          next_billing_at: addCycle(new Date(sub.next_billing_at), cycle).toISOString(),
        }).eq('id', sub.id);
        await grantCredits(sb, sub.user_id, order.credits, `plan_${order.planId}_renew`, orderId);
        summary.charged++;
      } else {
        summary.failed++;
        await markPayment(sb, orderId, order, 'failed', { failCode: res.code });
        const since = sub.past_due_since ? new Date(sub.past_due_since) : now;
        if (now.getTime() - since.getTime() >= PAST_DUE_GRACE_MS) {
          await downgradeToFree(sb, sub.id, sub.user_id, 'canceled');
          summary.downgraded++;
        } else {
          await sb.from('subscriptions').update({
            status: 'past_due', retry_count: (sub.retry_count ?? 0) + 1, past_due_since: since.toISOString(),
          }).eq('id', sub.id);
        }
      }
    } catch (e) {
      summary.errors.push(`${sub.id}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return summary;
}
