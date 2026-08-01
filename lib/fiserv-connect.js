import crypto from 'crypto';
import { getSetting, setSetting, isMaskedSecret, maskSecret, appBaseUrl } from './settings';

export const FISERV_PAYMENT_SETTING_KEY = 'fiserv_payment_config';

/** Scotia / Fiserv IPG Connect test defaults (override via env or admin settings). */
export const DEFAULT_FISERV_CONFIG = {
  enabled: false,
  /** test | production */
  environment: 'test',
  storeId: process.env.FISERV_STORE_ID || '',
  sharedSecret: process.env.FISERV_SHARED_SECRET || '',
  /** ISO 4217 numeric — Scotia letter specifies 840 (USD) */
  currency: process.env.FISERV_CURRENCY || '840',
  timezone: process.env.FISERV_TIMEZONE || 'America/Jamaica',
  gatewayUrl:
    process.env.FISERV_GATEWAY_URL ||
    'https://test.ipg-online.com/connect/gateway/processing',
};

export function parseFiservConfig(raw) {
  if (!raw) {
    return {
      ...DEFAULT_FISERV_CONFIG,
      storeId: process.env.FISERV_STORE_ID || DEFAULT_FISERV_CONFIG.storeId,
      sharedSecret: process.env.FISERV_SHARED_SECRET || '',
      currency: process.env.FISERV_CURRENCY || DEFAULT_FISERV_CONFIG.currency,
      timezone: process.env.FISERV_TIMEZONE || DEFAULT_FISERV_CONFIG.timezone,
      gatewayUrl: process.env.FISERV_GATEWAY_URL || DEFAULT_FISERV_CONFIG.gatewayUrl,
      enabled: Boolean(process.env.FISERV_STORE_ID && process.env.FISERV_SHARED_SECRET),
    };
  }
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const environment = parsed.environment === 'production' ? 'production' : 'test';
    const defaultGateway =
      environment === 'production'
        ? 'https://www.ipg-online.com/connect/gateway/processing'
        : 'https://test.ipg-online.com/connect/gateway/processing';

    return {
      enabled: parsed.enabled === true,
      environment,
      storeId: String(parsed.storeId || process.env.FISERV_STORE_ID || '').trim(),
      sharedSecret:
        typeof parsed.sharedSecret === 'string'
          ? parsed.sharedSecret
          : process.env.FISERV_SHARED_SECRET || '',
      currency: String(parsed.currency || process.env.FISERV_CURRENCY || '840').trim(),
      timezone: String(
        parsed.timezone || process.env.FISERV_TIMEZONE || 'America/Jamaica'
      ).trim(),
      gatewayUrl: String(parsed.gatewayUrl || defaultGateway).trim(),
    };
  } catch {
    return { ...DEFAULT_FISERV_CONFIG };
  }
}

export async function getFiservConfig() {
  const doc = await getSetting(FISERV_PAYMENT_SETTING_KEY);
  if (!doc?.value) {
    return parseFiservConfig(null);
  }
  const config = parseFiservConfig(doc.value);
  // Prefer env secret if Mongo has empty secret
  if (!config.sharedSecret && process.env.FISERV_SHARED_SECRET) {
    config.sharedSecret = process.env.FISERV_SHARED_SECRET;
  }
  if (!config.storeId && process.env.FISERV_STORE_ID) {
    config.storeId = process.env.FISERV_STORE_ID;
  }
  return config;
}

export async function saveFiservConfig(updates = {}) {
  const existing = await getFiservConfig();
  let sharedSecret = existing.sharedSecret || '';
  if (typeof updates.sharedSecret === 'string') {
    if (!updates.sharedSecret.trim() || isMaskedSecret(updates.sharedSecret)) {
      // keep
    } else {
      sharedSecret = updates.sharedSecret.trim();
    }
  }

  const next = parseFiservConfig({
    ...existing,
    ...updates,
    sharedSecret,
  });

  if (!next.storeId) {
    throw new Error('Store ID is required');
  }
  if (!next.sharedSecret) {
    throw new Error('Shared secret is required');
  }

  await setSetting(FISERV_PAYMENT_SETTING_KEY, JSON.stringify(next));
  return next;
}

export function toFiservAdminView(config) {
  return {
    enabled: config.enabled,
    environment: config.environment,
    storeId: config.storeId,
    sharedSecret: maskSecret(config.sharedSecret) || '',
    hasSharedSecret: Boolean(config.sharedSecret),
    currency: config.currency,
    timezone: config.timezone,
    gatewayUrl: config.gatewayUrl,
    responseSuccessUrl: `${appBaseUrl()}/api/payments/response/success`,
    responseFailUrl: `${appBaseUrl()}/api/payments/response/fail`,
    transactionNotificationUrl: `${appBaseUrl()}/api/payments/notification`,
  };
}

/**
 * Fiserv Connect hashExtended:
 * Sort all form params (except sharedsecret & hashExtended) alphabetically by name,
 * join values with '|', HMAC-SHA256 with shared secret as key, Base64 encode.
 */
export function createHashExtended(params, sharedSecret) {
  const entries = Object.entries(params)
    .filter(([key, value]) => {
      if (key === 'hashExtended' || key === 'sharedsecret') return false;
      if (value === undefined || value === null || value === '') return false;
      return true;
    })
    .sort(([a], [b]) => {
      // ASCII: uppercase before lowercase — localeCompare with sensitivity 'variant' isn't enough;
      // compare char codes for Connect's documented order.
      if (a < b) return -1;
      if (a > b) return 1;
      return 0;
    });

  const stringToHash = entries.map(([, v]) => String(v)).join('|');
  const hmac = crypto
    .createHmac('sha256', sharedSecret)
    .update(stringToHash, 'utf8')
    .digest();
  return hmac.toString('base64');
}

/**
 * Validate response_hash from gateway redirect/notification.
 * String: approval_code|chargetotal|currency|txndatetime|storename
 */
export function validateResponseHash(payload, sharedSecret) {
  const approval = payload.approval_code ?? payload.approvalCode;
  const chargetotal = payload.chargetotal;
  const currency = payload.currency;
  const txndatetime = payload.txndatetime;
  const storename = payload.storename || payload.storeId;
  const responseHash = payload.response_hash || payload.responseHash;

  if (!responseHash || !sharedSecret) return false;

  const str = [approval, chargetotal, currency, txndatetime, storename].join('|');
  const expected = crypto
    .createHmac('sha256', sharedSecret)
    .update(str, 'utf8')
    .digest('base64');

  try {
    const a = Buffer.from(expected);
    const b = Buffer.from(String(responseHash));
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/** Format amount as gateway expects, e.g. 13.00 */
export function formatChargeTotal(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0) {
    throw new Error('Invalid charge amount');
  }
  return n.toFixed(2);
}

/** txndatetime in YYYY:MM:DD-HH:mm:ss for a given IANA timezone */
export function formatTxnDateTime(timezone = 'America/Jamaica', date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const get = (type) => parts.find((p) => p.type === type)?.value || '00';
  return `${get('year')}:${get('month')}:${get('day')}-${get('hour')}:${get('minute')}:${get('second')}`;
}

/**
 * Build Connect HPP form fields for a sale.
 * @param {{ amount, oid, saveCard?: boolean, hosteddataid?: string, customerEmail?: string, customerName?: string, customParams?: object }} opts
 */
export async function buildSaleCheckoutForm(opts) {
  const config = await getFiservConfig();
  if (!config.enabled) {
    throw new Error('Online payments are not enabled');
  }
  if (!config.storeId || !config.sharedSecret) {
    throw new Error('Payment gateway is not configured');
  }

  const chargetotal = formatChargeTotal(opts.amount);
  const txndatetime = formatTxnDateTime(config.timezone);
  const base = appBaseUrl();

  const params = {
    txntype: 'sale',
    timezone: config.timezone,
    txndatetime,
    storename: config.storeId,
    currency: config.currency,
    chargetotal,
    checkoutoption: 'combinedpage',
    hash_algorithm: 'HMACSHA256',
    responseSuccessURL: `${base}/api/payments/response/success`,
    responseFailURL: `${base}/api/payments/response/fail`,
    transactionNotificationURL: `${base}/api/payments/notification`,
    oid: opts.oid,
  };

  if (opts.customerEmail) {
    params.email = opts.customerEmail;
  }
  if (opts.customerName) {
    params.bname = opts.customerName;
  }

  // Pay with previously saved vault token
  if (opts.hosteddataid) {
    params.hosteddataid = opts.hosteddataid;
  }

  // Save card for future use (Data Vault)
  if (opts.saveCard && !opts.hosteddataid) {
    params.assignToken = 'true';
    params.tokenType = 'MULTIPAY';
  }

  if (opts.customParams && typeof opts.customParams === 'object') {
    for (const [k, v] of Object.entries(opts.customParams)) {
      if (v !== undefined && v !== null && v !== '') {
        params[k] = String(v);
      }
    }
  }

  const hashExtended = createHashExtended(params, config.sharedSecret);
  params.hashExtended = hashExtended;

  // Debug aid: log the pipe string (never the secret) when hash issues are suspected
  if (process.env.FISERV_DEBUG_HASH === '1') {
    const debugString = Object.entries(params)
      .filter(([k, v]) => k !== 'hashExtended' && k !== 'sharedsecret' && v !== '' && v != null)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([, v]) => String(v))
      .join('|');
    console.log('[fiserv] hashExtended input:', debugString);
    console.log('[fiserv] hashExtended value:', hashExtended);
  }

  return {
    gatewayUrl: config.gatewayUrl,
    fields: params,
  };
}

/** Approval codes typically start with Y: for approved */
export function isApprovedPayment(payload) {
  const code = String(payload?.approval_code || '');
  const status = String(payload?.status || '').toUpperCase();
  if (status === 'APPROVED') return true;
  if (code.startsWith('Y:')) return true;
  return false;
}
