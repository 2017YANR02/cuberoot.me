/**
 * Operator-only recovery for old, never-confirmed personal Papay reservations.
 * No enrollment, cancellation, order creation or payment API. Dry run by default.
 * Review the provider results before repeating with --apply=<snapshot digest>.
 */
import { createHash, createSign, randomBytes } from 'node:crypto';
import { buildWechatV3Message, normalizePem } from '@app-foundation/payments/core';
import postgres from 'postgres';
import { databaseSettings } from '../src/db/settings.js';
import { verifyWechatSignature, wechatConfigured } from '../src/payment/wechat.js';
import { papayConfig, queryPapayDebit } from '../src/payment/wechat-papay.js';
import { RENEWAL_TEMPLATES } from '../src/payment/membership-renewal-policy.js';

const env = process.env;
const candidates = `
 SELECT c.id, c.wca_id, c.plan_slug, c.plan_id, c.appid, c.mch_id, c.contract_code,
        c.enrollment_serial, c.signing_method, c.price_cents, c.debit_cycle, c.next_debit_at,
        d.out_trade_no, d.trade_type, o.provider_txn, m.expires_at
 FROM membership_contracts c
 LEFT JOIN membership_renewal_debits d ON d.contract_id=c.id AND d.cycle=0
 LEFT JOIN membership_orders o ON o.out_trade_no=d.out_trade_no
 LEFT JOIN memberships m ON m.wca_id=c.wca_id
 WHERE c.state='pending' AND c.contract_id IS NULL AND c.verified_at IS NULL
   AND c.cancellation_requested_at IS NULL AND c.currency='CNY'
   AND c.consented_at < now() - interval '30 days'
   AND c.created_at < now() - interval '30 days'
   AND c.plan_slug IN ('monthly_auto_renew','yearly_auto_renew')
   AND NOT EXISTS (SELECT 1 FROM membership_renewal_debits x WHERE x.contract_id=c.id AND x.cycle<>0)
   AND ((c.signing_method='pure' AND c.debit_cycle=0 AND d.out_trade_no IS NULL)
     OR (c.signing_method='payment' AND c.debit_cycle=1 AND d.status='paid'
         AND d.trade_type IN ('MWEB','NATIVE') AND d.checkout_expires_at < now() - interval '30 days'
         AND o.status='paid' AND o.wca_id=c.wca_id AND o.provider='wechat' AND o.pay_channel='wechat_papay'
         AND o.amount_cents=c.price_cents AND o.currency='CNY' AND o.provider_txn IS NOT NULL
         AND o.paid_at < now() - interval '30 days' AND m.last_order_no=d.out_trade_no))
 ORDER BY c.id LIMIT 11`;

interface Reservation {
  id: string; wca_id: string; appid: string; mch_id: string; plan_id: string; contract_code: string;
  plan_slug: 'monthly_auto_renew' | 'yearly_auto_renew'; price_cents: number;
  signing_method: 'pure' | 'payment'; out_trade_no: string | null; provider_txn: string | null; trade_type: string | null;
}

// V2 -25 is unsigned. Only accept the precise, authenticated V3 absence result
// for the original merchant, template and full code. Never truncate legacy codes.
async function confirmMissing(row: Reservation) {
  const { appid, mchId } = papayConfig();
  const template = RENEWAL_TEMPLATES[row.plan_slug];
  if (!wechatConfigured() || row.appid !== appid || appid !== env.WECHAT_APPID
    || row.mch_id !== mchId || mchId !== env.WECHAT_MCHID || row.plan_id !== template.id
    || row.price_cents !== template.cents || !/^(?:[a-f0-9]{32}|[a-f0-9]{48})$/.test(row.contract_code)) return false;

  if (row.signing_method === 'payment') {
    if (!row.out_trade_no || !row.provider_txn) return false;
    const order = await queryPapayDebit(row.out_trade_no);
    if (order.trade_state !== 'SUCCESS' || order.contract_id || order.transaction_id !== row.provider_txn
      || order.total_fee !== String(row.price_cents) || order.fee_type !== 'CNY' || order.trade_type !== row.trade_type) return false;
  }

  const urlPath = `/v3/papay/sign/contracts/plan-id/${row.plan_id}/out-contract-code/${row.contract_code}`;
  const timestamp = String(Math.floor(Date.now() / 1000));
  const nonce = randomBytes(16).toString('hex');
  const message = buildWechatV3Message({ method: 'GET', urlPath, timestamp, nonce, body: '' });
  const signature = createSign('RSA-SHA256').update(message).sign(normalizePem(env.WECHAT_PRIVATE_KEY!, 'PRIVATE KEY'), 'base64');
  const response = await fetch('https://api.mch.weixin.qq.com' + urlPath, {
    method: 'GET', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: `WECHATPAY2-SHA256-RSA2048 mchid="${mchId}",nonce_str="${nonce}",signature="${signature}",timestamp="${timestamp}",serial_no="${env.WECHAT_CERT_SERIAL}"`,
      'Wechatpay-Serial': env.WECHAT_PLATFORM_PUBKEY_ID!, Accept: 'application/json', 'User-Agent': 'CubeRoot/1.0',
    },
  });
  const raw = await response.text();
  const header = (name: string) => response.headers.get('Wechatpay-' + name) ?? undefined;
  return response.status === 403 && verifyWechatSignature({
    serial: header('Serial'), timestamp: header('Timestamp'), nonce: header('Nonce'), signature: header('Signature'),
  }, raw) && JSON.parse(raw)?.code === 'CONTRACT_NOT_EXIST';
}

const digest = (rows: Reservation[]) => createHash('sha256').update(JSON.stringify(rows)).digest('hex');
async function main() {
  const args = process.argv.slice(2);
  const apply = args.length === 1 && /^--apply=[a-f0-9]{64}$/.test(args[0]!);
  if ((!apply && args.length) || !['127.0.0.1', 'localhost', '::1'].includes(env.DB_HOST ?? '') || !env.DB_NAME || !env.DB_USER) throw Error();
  const sql = postgres({ ...databaseSettings(), max: 1, connection: { default_transaction_read_only: !apply } });
  try {
    const rows = await sql.unsafe<Reservation[]>(candidates);
    if (!rows.length) { console.log('No matching reservations'); return; }
    const snapshot = digest(rows);
    if (rows.length > 10 || (apply && args[0] !== '--apply=' + snapshot)) throw Error();
    for (const row of rows) {
      if (!await confirmMissing(row)) throw Error();
      console.log(row.plan_slug, row.signing_method, 'signed absence confirmed');
    }
    if (!apply) { console.log('Dry run', rows.length, snapshot); return; }
    await sql.begin('isolation level serializable', async tx => {
      await tx.unsafe("SET LOCAL lock_timeout = '1s'");
      const locked = await tx.unsafe<Reservation[]>(candidates + ' FOR UPDATE OF c');
      if (digest(locked) !== snapshot) throw Error();
      for (const row of locked) {
        const changed = await tx`UPDATE membership_contracts SET state='terminated', verified_at=now(), next_debit_at=NULL
          WHERE id=${row.id} AND state='pending' AND contract_id IS NULL AND verified_at IS NULL RETURNING id`;
        if (changed.length !== 1) throw Error();
      }
    });
    console.log('Retired local reservations', rows.length);
  } finally { await sql.end({ timeout: 2 }); }
}
main().catch(() => { process.exitCode = 1; console.error('Reconciliation stopped. Recheck local and provider state before retrying.'); });
