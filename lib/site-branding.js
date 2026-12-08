import { getSetting, setSetting } from './settings';
import { ensureSerenitiSpelling } from './brand';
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
  // One-time: refresh prior default tagline to current brand copy.
  if (
    parsed.tagline === 'Find clarity and support with Serenitì by LuKaria' ||
    parsed.tagline === 'Find clarity and support with Serenity by LuKaria'
  ) {
    const next = { ...parsed, tagline: DEFAULT_SITE_BRANDING.tagline };
    await setSetting(SITE_BRANDING_SETTING_KEY, JSON.stringify(next));
    return next;
  }
  // One-time: physician/doctor-guided → personalized in stored footer copy.
  if (/physician-guided|doctor-guided/i.test(parsed.footerBlurb)) {
    const next = {
      ...parsed,
      footerBlurb: parsed.footerBlurb
        .replace(/physician-guided/gi, 'personalized')
        .replace(/doctor-guided/gi, 'personalized'),
    };
    await setSetting(SITE_BRANDING_SETTING_KEY, JSON.stringify(next));
    return next;
  }
  // Keep brand spelling Serenitì in stored tagline / footer.
  const spelled = {
    ...parsed,
    tagline: ensureSerenitiSpelling(parsed.tagline),
    footerBlurb: ensureSerenitiSpelling(parsed.footerBlurb),
  };
  if (spelled.tagline !== parsed.tagline || spelled.footerBlurb !== parsed.footerBlurb) {
    await setSetting(SITE_BRANDING_SETTING_KEY, JSON.stringify(spelled));
    return spelled;
  }
  return parsed;
}

export async function saveSiteBranding(updates = {}) {
  const existing = await getSiteBranding();
  const next = parseSiteBranding({ ...existing, ...updates });
  next.tagline = ensureSerenitiSpelling(next.tagline);
  next.footerBlurb = ensureSerenitiSpelling(next.footerBlurb);
  if (!next.email) throw new Error('Contact email is required');
  await setSetting(SITE_BRANDING_SETTING_KEY, JSON.stringify(next));
  return next;
}
