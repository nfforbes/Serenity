import { getSetting, setSetting } from './settings';
import {
  DEFAULT_SITE_BRANDING,
  parseSiteBranding,
  toSiteBrandingPublicView,
  toTelHref,
  toWhatsAppHref,
  digitsOnly,
} from './site-branding-shared';

export const SITE_BRANDING_SETTING_KEY = 'site_branding';

export {
  DEFAULT_SITE_BRANDING,
  parseSiteBranding,
  toSiteBrandingPublicView,
  toTelHref,
  toWhatsAppHref,
  digitsOnly,
};

export async function getSiteBranding() {
  const doc = await getSetting(SITE_BRANDING_SETTING_KEY);
  if (!doc?.value) {
    await setSetting(SITE_BRANDING_SETTING_KEY, JSON.stringify(DEFAULT_SITE_BRANDING));
    return { ...DEFAULT_SITE_BRANDING };
  }
  const parsed = parseSiteBranding(doc.value);
  const blob = `${parsed.tagline} ${parsed.footerBlurb}`.toLowerCase();
  // One-time rebrand: replace stored weight-loss branding with mental health defaults.
  if (
    blob.includes('weight loss') ||
    blob.includes('glp-1') ||
    blob.includes('glp1') ||
    blob.includes('lose weight')
  ) {
    const next = {
      ...parsed,
      tagline: DEFAULT_SITE_BRANDING.tagline,
      footerBlurb: DEFAULT_SITE_BRANDING.footerBlurb,
    };
    await setSetting(SITE_BRANDING_SETTING_KEY, JSON.stringify(next));
    return next;
  }
  return parsed;
}

export async function saveSiteBranding(updates = {}) {
  const existing = await getSiteBranding();
  const next = parseSiteBranding({ ...existing, ...updates });
  if (!next.email) throw new Error('Contact email is required');
  await setSetting(SITE_BRANDING_SETTING_KEY, JSON.stringify(next));
  return next;
}
