import { getSetting, setSetting, isMaskedSecret, maskSecret, appBaseUrl } from './settings';

export const CALENDAR_SETTING_KEY = 'calendar_config';

export const CALENDAR_PROVIDERS = [
  {
    id: 'calendly',
    label: 'Calendly',
    hint: 'Paste your Calendly event or scheduling page URL (e.g. https://calendly.com/you/30min).',
  },
  {
    id: 'calcom',
    label: 'Cal.com',
    hint: 'Paste your Cal.com booking link (e.g. https://cal.com/you/consultation).',
  },
  {
    id: 'outlook',
    label: 'Outlook / Microsoft Bookings',
    hint: 'Paste an Outlook Bookings page or shared calendar booking link.',
  },
  {
    id: 'google',
    label: 'Google Calendar',
    hint: 'Paste a Google Appointment Schedule or calendar booking link.',
  },
];

export const DEFAULT_CALENDAR_CONFIG = {
  provider: 'calendly',
  bookingUrl: 'https://calendly.com/kadriaf-lukariagroup/30min',
  /** Alias for embed; defaults to bookingUrl when empty. */
  eventTypeUrl: '',
  /**
   * Direct Calendly API event type URI (https://api.calendly.com/event_types/…).
   * When set, in-app scheduling skips GET /users/me (avoids needing users:read scope).
   */
  eventTypeUri: '',
  bookingLabel: 'Book an appointment',
  enabled: true,
  /** Optional API token for Calendly / Cal.com (stored server-side only). */
  apiToken: '',
  /** Calendly webhook signing key (Calendly → Webhooks → Signing Key). */
  webhookSigningKey: '',
  /**
   * Admin-defined appointment types patients can book on /schedule.
   * Each maps to a Calendly event type (URL and/or API URI).
   */
  appointmentTypes: [],
};

/**
 * @param {unknown} raw
 * @param {number} [index]
 * @returns {{ id: string, name: string, durationMinutes: number|null, eventTypeUrl: string, eventTypeUri: string, enabled: boolean } | null}
 */
export function normalizeAppointmentType(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim();
  if (!name) return null;
  const id = String(raw.id || '').trim() || `type-${index + 1}`;
  const durationRaw = raw.durationMinutes;
  let durationMinutes = null;
  if (durationRaw !== '' && durationRaw != null) {
    const n = Number(durationRaw);
    if (Number.isFinite(n) && n > 0) durationMinutes = Math.round(n);
  }
  return {
    id,
    name,
    durationMinutes,
    eventTypeUrl: String(raw.eventTypeUrl || '').trim(),
    eventTypeUri: String(raw.eventTypeUri || '').trim(),
    enabled: raw.enabled !== false,
  };
}

/**
 * @param {unknown} raw
 * @returns {ReturnType<typeof normalizeAppointmentType>[]}
 */
export function parseAppointmentTypes(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  raw.forEach((item, index) => {
    const type = normalizeAppointmentType(item, index);
    if (!type) return;
    let id = type.id;
    if (seen.has(id)) id = `${id}-${index + 1}`;
    seen.add(id);
    out.push({ ...type, id });
  });
  return out;
}

/** Types patients may book (enabled + has Calendly URL or URI). */
export function getBookableAppointmentTypes(config) {
  const configured = parseAppointmentTypes(config?.appointmentTypes).filter(
    (t) => t.enabled && (t.eventTypeUri || t.eventTypeUrl)
  );
  if (configured.length) return configured;

  // Legacy single event type on org/doctor config
  const eventTypeUrl = String(config?.eventTypeUrl || config?.bookingUrl || '').trim();
  const eventTypeUri = String(config?.eventTypeUri || '').trim();
  if (!eventTypeUri && !eventTypeUrl) return [];
  return [
    {
      id: 'default',
      name: 'Consultation',
      durationMinutes: 30,
      eventTypeUrl,
      eventTypeUri,
      enabled: true,
    },
  ];
}

/** Public/safe view of appointment types for schedule UI. */
export function toAppointmentTypesPublicView(config) {
  return getBookableAppointmentTypes(config).map((t) => ({
    id: t.id,
    name: t.name,
    durationMinutes: t.durationMinutes,
  }));
}

export function resolveAppointmentType(config, appointmentTypeId) {
  const types = getBookableAppointmentTypes(config);
  if (!types.length) return null;
  if (appointmentTypeId) {
    return types.find((t) => t.id === appointmentTypeId) || null;
  }
  // Only auto-select when there is a single bookable type
  return types.length === 1 ? types[0] : null;
}

/** Overlay selected appointment type onto a calendar config for Calendly API calls. */
export function applyAppointmentTypeToConfig(config, appointmentType) {
  if (!appointmentType) return config;
  return {
    ...config,
    eventTypeUrl:
      appointmentType.eventTypeUrl ||
      config.eventTypeUrl ||
      config.bookingUrl ||
      '',
    // Keep org/doctor URI when the type has none (legacy / incomplete import)
    eventTypeUri: appointmentType.eventTypeUri || config.eventTypeUri || '',
    bookingUrl:
      appointmentType.eventTypeUrl ||
      config.bookingUrl ||
      config.eventTypeUrl ||
      '',
  };
}

export function parseCalendarConfig(raw) {
  if (!raw) return { ...DEFAULT_CALENDAR_CONFIG, appointmentTypes: [] };
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const provider = CALENDAR_PROVIDERS.some((p) => p.id === parsed.provider)
      ? parsed.provider
      : DEFAULT_CALENDAR_CONFIG.provider;
    return {
      provider,
      bookingUrl: String(parsed.bookingUrl || DEFAULT_CALENDAR_CONFIG.bookingUrl).trim(),
      eventTypeUrl: String(
        parsed.eventTypeUrl || parsed.bookingUrl || DEFAULT_CALENDAR_CONFIG.eventTypeUrl || ''
      ).trim(),
      eventTypeUri: String(parsed.eventTypeUri || DEFAULT_CALENDAR_CONFIG.eventTypeUri || '').trim(),
      bookingLabel: String(
        parsed.bookingLabel || DEFAULT_CALENDAR_CONFIG.bookingLabel
      ).trim(),
      enabled: parsed.enabled !== false,
      apiToken: typeof parsed.apiToken === 'string' ? parsed.apiToken : '',
      webhookSigningKey:
        typeof parsed.webhookSigningKey === 'string' ? parsed.webhookSigningKey : '',
      appointmentTypes: parseAppointmentTypes(parsed.appointmentTypes),
    };
  } catch {
    return { ...DEFAULT_CALENDAR_CONFIG, appointmentTypes: [] };
  }
}

export async function getCalendarConfig() {
  const doc = await getSetting(CALENDAR_SETTING_KEY);
  if (!doc?.value) {
    await setSetting(CALENDAR_SETTING_KEY, JSON.stringify(DEFAULT_CALENDAR_CONFIG));
    return { ...DEFAULT_CALENDAR_CONFIG };
  }
  return parseCalendarConfig(doc.value);
}

function resolveSecret(existingValue, incoming) {
  if (typeof incoming !== 'string') return existingValue || '';
  if (!incoming.trim() || isMaskedSecret(incoming)) {
    return existingValue || '';
  }
  return incoming.trim();
}

export async function saveCalendarConfig(updates = {}) {
  const existing = await getCalendarConfig();
  const apiToken = resolveSecret(existing.apiToken, updates.apiToken);
  const webhookSigningKey = resolveSecret(
    existing.webhookSigningKey,
    updates.webhookSigningKey
  );

  const appointmentTypes =
    updates.appointmentTypes !== undefined
      ? parseAppointmentTypes(updates.appointmentTypes)
      : existing.appointmentTypes;

  for (const type of appointmentTypes) {
    if (!type.eventTypeUri && !type.eventTypeUrl) {
      throw new Error(
        `Appointment type "${type.name}" needs an Event type URL or Event Type API URI`
      );
    }
  }

  const next = parseCalendarConfig({
    ...existing,
    ...updates,
    apiToken,
    webhookSigningKey,
    appointmentTypes,
  });

  if (!next.bookingUrl) {
    throw new Error('Booking URL is required');
  }

  if (!next.eventTypeUrl) {
    next.eventTypeUrl = next.bookingUrl;
  }

  await setSetting(CALENDAR_SETTING_KEY, JSON.stringify(next));
  return next;
}

/** Safe for admin GET responses (mask secrets). */
export function toCalendarAdminView(config) {
  return {
    provider: config.provider,
    bookingUrl: config.bookingUrl,
    eventTypeUrl: config.eventTypeUrl || config.bookingUrl,
    eventTypeUri: config.eventTypeUri || '',
    bookingLabel: config.bookingLabel,
    enabled: config.enabled,
    apiToken: maskSecret(config.apiToken) || '',
    hasApiToken: Boolean(config.apiToken),
    webhookSigningKey: maskSecret(config.webhookSigningKey) || '',
    hasWebhookSigningKey: Boolean(config.webhookSigningKey),
    webhookUrl: `${appBaseUrl()}/api/calendly/webhook`,
    appointmentTypes: parseAppointmentTypes(config.appointmentTypes),
  };
}

/** Safe for public/client use. */
export function toCalendarPublicView(config) {
  const bookingUrl = config.enabled
    ? config.bookingUrl
    : DEFAULT_CALENDAR_CONFIG.bookingUrl;
  return {
    provider: config.provider,
    bookingUrl,
    eventTypeUrl: config.enabled
      ? config.eventTypeUrl || config.bookingUrl
      : DEFAULT_CALENDAR_CONFIG.bookingUrl,
    bookingLabel: config.bookingLabel || DEFAULT_CALENDAR_CONFIG.bookingLabel,
    enabled: config.enabled !== false,
  };
}

export async function getPublicBookingUrl() {
  const config = await getCalendarConfig();
  return toCalendarPublicView(config).bookingUrl;
}

/** Prefer event type / embed URL, fall back to booking URL. */
export async function getCalendlyEmbedUrl() {
  const config = await getCalendarConfig();
  if (!config.enabled) {
    return DEFAULT_CALENDAR_CONFIG.bookingUrl;
  }
  return config.eventTypeUrl || config.bookingUrl || DEFAULT_CALENDAR_CONFIG.bookingUrl;
}
