import { getSetting, setSetting } from './settings';
import { ensureSerenitiSpellingDeep } from './brand';
import { LOCATIONS as DEFAULT_LOCATIONS } from './business';

export const CONTACT_PAGE_SETTING_KEY = 'contact_page_content';

function newId(prefix = 'loc') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const DEFAULT_CONTACT_PAGE_CONTENT = {
  locations: DEFAULT_LOCATIONS.map((loc, index) => ({
    id: `location-${index + 1}`,
    name: loc.name,
    displayAddress: loc.displayAddress,
    streetAddress: loc.address?.streetAddress || '',
    addressLocality: loc.address?.addressLocality || '',
    addressRegion: loc.address?.addressRegion || '',
    addressCountry: loc.address?.addressCountry || 'JM',
    hours: loc.hours || '',
    description: loc.description || '',
    cid: loc.cid || '',
    mapUrl: loc.mapUrl || '',
    enabled: true,
  })),
  review: {
    enabled: true,
    title: 'Review us on Google',
    linkUrl: 'https://g.page/r/CUDqgH0L5TaJEBM/review',
    linkLabel: 'Leave a Review',
    qrImageUrl: '/images/serenity review qr code.webp',
    helpText: 'Scan the QR code or click the link to share your experience with us',
  },
};

function normalizeLocation(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim();
  if (!name) return null;
  return {
    id: String(raw.id || '').trim() || newId(`loc${index}`),
    name,
    displayAddress: String(raw.displayAddress || '').trim(),
    streetAddress: String(raw.streetAddress || raw.address?.streetAddress || '').trim(),
    addressLocality: String(
      raw.addressLocality || raw.address?.addressLocality || ''
    ).trim(),
    addressRegion: String(
      raw.addressRegion || raw.address?.addressRegion || ''
    ).trim(),
    addressCountry: String(
      raw.addressCountry || raw.address?.addressCountry || 'JM'
    ).trim(),
    hours: String(raw.hours || '').trim(),
    description: String(raw.description || '').trim(),
    cid: String(raw.cid || '').trim(),
    mapUrl: String(raw.mapUrl || '').trim(),
    enabled: raw.enabled !== false,
  };
}

function normalizeReview(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    enabled: src.enabled !== false,
    title: String(src.title || DEFAULT_CONTACT_PAGE_CONTENT.review.title).trim(),
    linkUrl: String(src.linkUrl || '').trim(),
    linkLabel: String(
      src.linkLabel || DEFAULT_CONTACT_PAGE_CONTENT.review.linkLabel
    ).trim(),
    qrImageUrl: String(
      src.qrImageUrl || DEFAULT_CONTACT_PAGE_CONTENT.review.qrImageUrl
    ).trim(),
    helpText: String(
      src.helpText || DEFAULT_CONTACT_PAGE_CONTENT.review.helpText
    ).trim(),
  };
}

export function parseContactPageContent(raw) {
  if (!raw) {
    return JSON.parse(JSON.stringify(DEFAULT_CONTACT_PAGE_CONTENT));
  }
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const locations = Array.isArray(parsed.locations)
      ? parsed.locations.map((l, i) => normalizeLocation(l, i)).filter(Boolean)
      : [];
    return {
      locations: locations.length
        ? locations
        : JSON.parse(JSON.stringify(DEFAULT_CONTACT_PAGE_CONTENT.locations)),
      review: normalizeReview(parsed.review),
    };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_CONTACT_PAGE_CONTENT));
  }
}

export async function getContactPageContent() {
  const doc = await getSetting(CONTACT_PAGE_SETTING_KEY);
  if (!doc?.value) {
    await setSetting(
      CONTACT_PAGE_SETTING_KEY,
      JSON.stringify(DEFAULT_CONTACT_PAGE_CONTENT)
    );
    return JSON.parse(JSON.stringify(DEFAULT_CONTACT_PAGE_CONTENT));
  }
  const parsed = parseContactPageContent(doc.value);
  const spelled = ensureSerenitiSpellingDeep(parsed);
  if (JSON.stringify(spelled) !== JSON.stringify(parsed)) {
    await setSetting(CONTACT_PAGE_SETTING_KEY, JSON.stringify(spelled));
  }
  return spelled;
}

export async function saveContactPageContent(updates = {}) {
  const next = ensureSerenitiSpellingDeep(parseContactPageContent(updates));
  if (!next.locations.length) {
    throw new Error('Add at least one location');
  }
  await setSetting(CONTACT_PAGE_SETTING_KEY, JSON.stringify(next));
  return next;
}

/** Enabled locations shaped for Contact UI + JSON-LD */
export function toPublicContactLocations(content) {
  const parsed = parseContactPageContent(content);
  return parsed.locations
    .filter((l) => l.enabled)
    .map((l) => ({
      id: l.id,
      name: l.name,
      displayAddress: l.displayAddress,
      hours: l.hours,
      description: l.description,
      cid: l.cid,
      mapUrl: l.mapUrl,
      address: {
        streetAddress: l.streetAddress,
        addressLocality: l.addressLocality,
        addressRegion: l.addressRegion,
        addressCountry: l.addressCountry || 'JM',
      },
    }));
}

export function toPublicContactReview(content) {
  const review = parseContactPageContent(content).review;
  if (!review.enabled || !review.linkUrl) return null;
  return review;
}
