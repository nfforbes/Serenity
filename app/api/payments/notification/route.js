import { NextResponse } from 'next/server';
import {
  getFiservConfig,
  validateResponseHash,
} from '../../../../lib/fiserv-connect';
import { applyGatewayResponse } from '../../../../lib/payments';

export const dynamic = 'force-dynamic';

async function readPayload(request) {
  const contentType = request.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return request.json();
  }
  if (
    contentType.includes('application/x-www-form-urlencoded') ||
    contentType.includes('multipart/form-data')
  ) {
    const form = await request.formData();
    const payload = {};
    for (const [key, value] of form.entries()) {
      payload[key] = typeof value === 'string' ? value : value.name;
    }
    return payload;
  }
  // Try URL search params (GET)
  const url = new URL(request.url);
  if ([...url.searchParams.keys()].length) {
    return Object.fromEntries(url.searchParams.entries());
  }
  const text = await request.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return Object.fromEntries(new URLSearchParams(text).entries());
  }
}

/**
 * Server-to-server / browser notification from Fiserv Connect.
 * Must be public (no Auth0 session).
 */
export async function POST(request) {
  try {
    const payload = await readPayload(request);
    const config = await getFiservConfig();
    const hashValid = validateResponseHash(payload, config.sharedSecret);

    if (!hashValid) {
      console.warn('[payments notification] invalid response_hash', payload?.oid);
    }

    await applyGatewayResponse(payload, { hashValid });

    // Gateway expects 200 OK
    return new NextResponse('OK', { status: 200 });
  } catch (error) {
    console.error('[payments notification]', error);
    return new NextResponse('ERROR', { status: 500 });
  }
}

export async function GET(request) {
  return POST(request);
}
