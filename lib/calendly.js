import crypto from 'crypto';
import { getCalendarConfig } from './calendar-config';

const CALENDLY_API = 'https://api.calendly.com';

/**
 * Extract UUID from a Calendly URI (last path segment).
 * @param {string} uri
 */
export function calendlyUuidFromUri(uri) {
  if (!uri) return null;
  const parts = String(uri).split('/').filter(Boolean);
  return parts[parts.length - 1] || null;
}

async function calendlyFetch(path, { method = 'GET', body, token } = {}) {
  const config = token ? { apiToken: token } : await getCalendarConfig();
  const apiToken = token || config.apiToken;
  if (!apiToken) {
    throw new Error('Calendly API token is not configured (System Settings → Calendar)');
  }

  const res = await fetch(`${CALENDLY_API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    const requiredScopes = Array.isArray(data?.required_scopes)
      ? data.required_scopes
      : Array.isArray(data?.details?.[0]?.required_scopes)
        ? data.details[0].required_scopes
        : null;
    const paramDetails = Array.isArray(data?.details)
      ? data.details
          .map((d) =>
            d?.parameter
              ? `${d.parameter}: ${d.message || 'invalid'}`
              : d?.message || null
          )
          .filter(Boolean)
          .join('; ')
      : '';
    let msg =
      data?.message ||
      data?.title ||
      paramDetails ||
      data?.raw ||
      `Calendly API error ${res.status}`;
    if (paramDetails && data?.message) {
      msg = `${data.message} (${paramDetails})`;
    }
    if (requiredScopes?.length) {
      msg = `${typeof msg === 'string' ? msg : JSON.stringify(msg)} Missing Calendly scopes: ${requiredScopes.join(', ')}. In your Calendly app (Serenitì), enable User management (users:read) — Scheduling alone is not enough for /users/me. Or paste the Event Type API URI in System Settings → Calendar to skip that call.`;
    }
    if (
      typeof msg === 'string' &&
      /supplied parameters are invalid/i.test(msg) &&
      String(path).includes('event_type_available_times')
    ) {
      msg = `${msg} Usually this means start_time was in the past, or event_type is wrong/inactive.`;
    }
    const err = new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
    err.status = res.status;
    err.data = data;
    err.requiredScopes = requiredScopes;
    throw err;
  }

  return data;
}

export async function getCurrentCalendlyUser(token) {
  const data = await calendlyFetch('/users/me', { token });
  return data?.resource || data;
}

/**
 * List Calendly event types for the token’s user.
 * Requires users:read (GET /users/me) unless you already know the user URI.
 * @returns {Promise<Array<{
 *   uri: string,
 *   name: string,
 *   duration: number|null,
 *   schedulingUrl: string,
 *   active: boolean,
 *   slug: string,
 * }>>}
 */
export async function listCalendlyEventTypes(token) {
  let me;
  try {
    me = await getCurrentCalendlyUser(token);
  } catch (err) {
    if (err.requiredScopes?.length || /required_scopes|users:read/i.test(err.message || '')) {
      throw new Error(
        `${err.message} Tip: enable User management → users:read on the Serenitì Calendly app so we can list your event types.`
      );
    }
    throw err;
  }
  const userUri = me?.uri;
  if (!userUri) {
    throw new Error('Could not resolve Calendly user for API token');
  }

  const collected = [];
  let path = `/event_types?user=${encodeURIComponent(userUri)}&count=100`;
  for (let i = 0; i < 5; i += 1) {
    const page = await calendlyFetch(path, { token });
    collected.push(...(page?.collection || []));
    const next = page?.pagination?.next_page;
    if (!next) break;
    path = next.replace(CALENDLY_API, '');
  }

  return collected.map((et) => ({
    uri: et.uri || '',
    name: et.name || et.slug || 'Untitled',
    duration: Number.isFinite(Number(et.duration)) ? Number(et.duration) : null,
    schedulingUrl: et.scheduling_url || '',
    active: et.active !== false,
    slug: et.slug || '',
  }));
}

/** Normalize a Calendly scheduling page URL for comparison. */
export function normalizeSchedulingUrl(url) {
  if (!url) return '';
  try {
    const u = new URL(url);
    u.hash = '';
    u.search = '';
    const path = u.pathname.replace(/\/+$/, '');
    return `${u.origin}${path}`.toLowerCase();
  } catch {
    return String(url).trim().toLowerCase().replace(/\/+$/, '');
  }
}

/**
 * Prefer an exact scheduling URL match. Do not treat longer Calendly URLs that
 * merely start with the configured path as matches (e.g. …/consultation-in-person
 * must not win over …/consultation).
 */
export function findEventTypeBySchedulingUrl(eventTypes, targetUrl) {
  const target = normalizeSchedulingUrl(targetUrl);
  if (!target || !Array.isArray(eventTypes)) return null;

  const exact = eventTypes.find((et) => {
    const scheduling = normalizeSchedulingUrl(et.schedulingUrl || et.scheduling_url);
    return scheduling && scheduling === target;
  });
  if (exact) return exact;

  // Target is more specific than a listed URL (rare)
  const parent = eventTypes.find((et) => {
    const scheduling = normalizeSchedulingUrl(et.schedulingUrl || et.scheduling_url);
    return (
      scheduling &&
      scheduling !== target &&
      (target === scheduling || target.startsWith(`${scheduling}/`))
    );
  });
  return parent || null;
}

/**
 * Resolve the Calendly event type URI from calendar settings (booking / event type URL).
 */
export async function resolveEventTypeUri(config) {
  const configuredUri = String(config?.eventTypeUri || '').trim();
  if (configuredUri.includes('api.calendly.com/event_types/')) {
    return configuredUri;
  }
  // Allow pasting just the UUID
  if (/^[a-f0-9-]{10,}$/i.test(configuredUri) && !configuredUri.includes('/')) {
    return `https://api.calendly.com/event_types/${configuredUri}`;
  }

  const target = normalizeSchedulingUrl(config?.eventTypeUrl || config?.bookingUrl);
  if (!target) {
    throw new Error('Calendly booking / event type URL is not configured');
  }

  const collected = await listCalendlyEventTypes(config?.apiToken);
  const match = findEventTypeBySchedulingUrl(collected, target);

  if (!match?.uri) {
    throw new Error(
      'No Calendly event type matches the configured booking URL. Check System Settings → Calendar (URL + API token), or Import appointment types and set each Event Type API URI.'
    );
  }

  return match.uri;
}

/**
 * List available times for an event type (API allows ≤31 days per request).
 * Calendly returns a generic 400 ("The supplied parameters are invalid") if
 * start_time is in the past — always clamp to now.
 * @returns {Promise<Array<{ start_time: string, status?: string }>>}
 */
export async function getEventTypeAvailableTimes({
  eventTypeUri,
  startTime,
  endTime,
  token,
} = {}) {
  if (!eventTypeUri || !startTime || !endTime) {
    throw new Error('eventTypeUri, startTime, and endTime are required');
  }

  const now = Date.now();
  let startMs = new Date(startTime).getTime();
  let endMs = new Date(endTime).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    throw new Error('startTime and endTime must be valid dates');
  }

  // Past start_time → Calendly 400 "The supplied parameters are invalid"
  if (startMs < now) {
    startMs = now + 60 * 1000; // 1 minute ahead
  }
  // Calendly allows at most 7 days; keep strictly under to avoid edge rejections
  const maxSpanMs = 7 * 24 * 60 * 60 * 1000 - 1000;
  if (endMs - startMs > maxSpanMs) {
    endMs = startMs + maxSpanMs;
  }
  if (endMs <= startMs) {
    endMs = startMs + 6 * 24 * 60 * 60 * 1000;
  }

  const qs = new URLSearchParams({
    event_type: eventTypeUri,
    start_time: new Date(startMs).toISOString(),
    end_time: new Date(endMs).toISOString(),
  });
  const data = await calendlyFetch(`/event_type_available_times?${qs.toString()}`, {
    token,
  });
  return (data?.collection || []).filter((s) => !s.status || s.status === 'available');
}

/**
 * Book via Scheduling API (Create Event Invitee). Requires paid Calendly + PAT.
 * @see https://developer.calendly.com/api-docs/p3ghrxrwbl8kqe-create-event-invitee-scheduling-api
 */
export async function createEventInvitee({
  eventTypeUri,
  startTime,
  invitee,
  location,
  tracking,
  token,
} = {}) {
  if (!eventTypeUri || !startTime || !invitee?.email) {
    throw new Error('eventTypeUri, startTime, and invitee.email are required');
  }

  const body = {
    event_type: eventTypeUri,
    start_time: new Date(startTime).toISOString().replace(/\.\d{3}Z$/, 'Z'),
    invitee: {
      name: invitee.name || invitee.email,
      email: String(invitee.email).trim().toLowerCase(),
      timezone: invitee.timezone || 'America/Jamaica',
      ...(invitee.first_name ? { first_name: invitee.first_name } : {}),
      ...(invitee.last_name ? { last_name: invitee.last_name } : {}),
    },
  };
  if (location) body.location = location;
  if (tracking) body.tracking = tracking;

  const data = await calendlyFetch('/invitees', {
    method: 'POST',
    body,
    token,
  });
  return data?.resource || data;
}

export async function getEvent(eventUriOrUuid) {
  const uuid = eventUriOrUuid.includes('http')
    ? calendlyUuidFromUri(eventUriOrUuid)
    : eventUriOrUuid;
  return calendlyFetch(`/scheduled_events/${uuid}`);
}

/**
 * List scheduled events for the token’s Calendly user.
 * @returns {Promise<Array<object>>} raw Calendly scheduled event resources
 */
export async function listCalendlyScheduledEvents({
  token,
  minStartTime,
  maxStartTime,
  status = 'active',
} = {}) {
  const me = await getCurrentCalendlyUser(token);
  const userUri = me?.uri;
  if (!userUri) {
    throw new Error('Could not resolve Calendly user for API token');
  }

  const collected = [];
  const qs = new URLSearchParams({
    user: userUri,
    count: '100',
  });
  if (status) qs.set('status', status);
  if (minStartTime) qs.set('min_start_time', new Date(minStartTime).toISOString());
  if (maxStartTime) qs.set('max_start_time', new Date(maxStartTime).toISOString());

  let path = `/scheduled_events?${qs.toString()}`;
  for (let i = 0; i < 10; i += 1) {
    const page = await calendlyFetch(path, { token });
    collected.push(...(page?.collection || []));
    const next = page?.pagination?.next_page;
    if (!next) break;
    path = next.replace(CALENDLY_API, '');
  }
  return collected;
}

/**
 * List invitees for a scheduled event.
 */
export async function listCalendlyEventInvitees(eventUriOrUuid, token) {
  const uuid = String(eventUriOrUuid).includes('http')
    ? calendlyUuidFromUri(eventUriOrUuid)
    : eventUriOrUuid;
  if (!uuid) return [];

  const collected = [];
  let path = `/scheduled_events/${uuid}/invitees?count=100`;
  for (let i = 0; i < 5; i += 1) {
    const page = await calendlyFetch(path, { token });
    collected.push(...(page?.collection || []));
    const next = page?.pagination?.next_page;
    if (!next) break;
    path = next.replace(CALENDLY_API, '');
  }
  return collected;
}

export async function getInvitee(eventUuid, inviteeUuid) {
  return calendlyFetch(`/scheduled_events/${eventUuid}/invitees/${inviteeUuid}`);
}

/**
 * Cancel a scheduled invitee via Calendly API.
 */
export async function cancelInvitee({
  eventUriOrUuid,
  inviteeUriOrUuid,
  reason = 'Canceled via Serenitì portal',
}) {
  const eventUuid = String(eventUriOrUuid).includes('http')
    ? calendlyUuidFromUri(eventUriOrUuid)
    : eventUriOrUuid;
  const inviteeUuid = String(inviteeUriOrUuid).includes('http')
    ? calendlyUuidFromUri(inviteeUriOrUuid)
    : inviteeUriOrUuid;
  return calendlyFetch(
    `/scheduled_events/${eventUuid}/invitees/${inviteeUuid}/cancellation`,
    {
      method: 'POST',
      body: { reason },
    }
  );
}

/** Cancel entire scheduled event (single-invitee events). */
export async function cancelEvent(eventUriOrUuid, reason = 'Canceled via Serenitì portal') {
  const uuid = String(eventUriOrUuid).includes('http')
    ? calendlyUuidFromUri(eventUriOrUuid)
    : eventUriOrUuid;
  return calendlyFetch(`/scheduled_events/${uuid}/cancellation`, {
    method: 'POST',
    body: { reason },
  });
}

/**
 * Verify Calendly webhook signature.
 * Header format: t=<timestamp>,v1=<hmac>
 */
export function verifyCalendlyWebhookSignature(rawBody, signatureHeader, signingKey) {
  if (!signingKey) {
    return { ok: true, skipped: true };
  }
  if (!signatureHeader || !rawBody) {
    return { ok: false, error: 'Missing signature or body' };
  }

  const parts = Object.fromEntries(
    String(signatureHeader)
      .split(',')
      .map((p) => {
        const [k, ...rest] = p.trim().split('=');
        return [k, rest.join('=')];
      })
  );

  const timestamp = parts.t;
  const signature = parts.v1;
  if (!timestamp || !signature) {
    return { ok: false, error: 'Invalid signature header' };
  }

  const ageMs = Math.abs(Date.now() - Number(timestamp) * 1000);
  if (Number.isFinite(ageMs) && ageMs > 5 * 60 * 1000) {
    return { ok: false, error: 'Signature timestamp too old' };
  }

  const signedPayload = `${timestamp}.${rawBody}`;
  const expected = crypto
    .createHmac('sha256', signingKey)
    .update(signedPayload, 'utf8')
    .digest('hex');

  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signature, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, error: 'Signature mismatch' };
  }

  return { ok: true };
}

/**
 * Normalize invitee.created / invitee.canceled payload into appointment fields.
 */
export function parseCalendlyWebhookPayload(payload) {
  const event = payload?.event || payload?.payload?.event;
  const invitee = payload?.payload || payload?.invitee;
  const eventName = payload?.event;
  const p = payload?.payload || {};

  const scheduledEvent = p.scheduled_event || event || {};
  const inviteeUri = p.uri || invitee?.uri || null;
  const eventUri = scheduledEvent.uri || p.event || null;
  const startTime = scheduledEvent.start_time || p.start_time || null;
  const endTime = scheduledEvent.end_time || p.end_time || null;
  const meetingUrl =
    scheduledEvent.location?.join_url ||
    p.location?.join_url ||
    scheduledEvent.location?.location ||
    null;

  return {
    eventName,
    inviteeUri,
    eventUri,
    eventUuid: calendlyUuidFromUri(eventUri),
    email: (p.email || invitee?.email || '').toLowerCase() || null,
    name: p.name || invitee?.name || null,
    startTime,
    endTime,
    timezone: p.timezone || scheduledEvent.timezone || null,
    cancelUrl: p.cancel_url || invitee?.cancel_url || null,
    rescheduleUrl: p.reschedule_url || invitee?.reschedule_url || null,
    meetingUrl,
    eventTypeName:
      scheduledEvent.name ||
      p.scheduled_event?.name ||
      p.event_type?.name ||
      null,
    status: eventName === 'invitee.canceled' ? 'canceled' : 'scheduled',
  };
}
