import { NextResponse } from 'next/server';
import {
  getFiservConfig,
  validateResponseHash,
  isApprovedPayment,
} from './fiserv-connect';
import { applyGatewayResponse } from './payments';
import { appBaseUrl } from './settings';

async function readPayload(request) {
  const contentType = request.headers.get('content-type') || '';
  let payload = {};

  if (request.method === 'GET') {
    return Object.fromEntries(new URL(request.url).searchParams.entries());
  }

  if (contentType.includes('json')) {
    return request.json();
  }

  try {
    const form = await request.formData();
    for (const [key, value] of form.entries()) {
      payload[key] = typeof value === 'string' ? value : value.name;
    }
    if (Object.keys(payload).length) return payload;
  } catch {
    /* fall through */
  }

  const text = await request.text();
  if (!text) return payload;
  try {
    return JSON.parse(text);
  } catch {
    return Object.fromEntries(new URLSearchParams(text).entries());
  }
}

function buildResultRedirect(base, { status, payload, hashValid }) {
  const params = new URLSearchParams();
  params.set('status', status);
  if (payload.oid) params.set('oid', String(payload.oid));
  if (payload.status) params.set('gatewayStatus', String(payload.status));
  if (payload.approval_code) params.set('approval', String(payload.approval_code));
  if (payload.fail_reason) params.set('reason', String(payload.fail_reason));
  if (payload.processor_response_code) {
    params.set('processorCode', String(payload.processor_response_code));
  }
  if (payload.fail_rc) params.set('failRc', String(payload.fail_rc));
  params.set('hashOk', hashValid ? '1' : '0');
  return NextResponse.redirect(new URL(`/checkout/result?${params.toString()}`, base));
}

/**
 * @param {Request} request
 * @param {'success' | 'fail'} kind
 */
export async function handlePaymentBrowserResponse(request, kind) {
  const payload = await readPayload(request);
  console.log(`[payments response/${kind}]`, {
    oid: payload.oid,
    status: payload.status,
    approval_code: payload.approval_code,
    fail_reason: payload.fail_reason,
    processor_response_code: payload.processor_response_code,
    keys: Object.keys(payload),
  });

  const config = await getFiservConfig();
  const hashValid = validateResponseHash(payload, config.sharedSecret);
  if (!hashValid) {
    console.warn(`[payments response/${kind}] response_hash validation failed`, {
      oid: payload.oid,
      hasSecret: Boolean(config.sharedSecret),
      hasHash: Boolean(payload.response_hash || payload.responseHash),
    });
  }

  try {
    await applyGatewayResponse(payload, { hashValid });
  } catch (err) {
    console.error(`[payments response/${kind}] applyGatewayResponse`, err);
  }

  const approved = isApprovedPayment(payload);
  const success = kind === 'success' && approved;

  return buildResultRedirect(appBaseUrl(), {
    status: success ? 'success' : 'failed',
    payload,
    hashValid,
  });
}
