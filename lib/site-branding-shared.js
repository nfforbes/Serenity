export const DEFAULT_SITE_BRANDING = {
  phone: '+1 (876) 290-3659',
  whatsapp: '18762903659',
  email: 'info@lukariagroup.com',
  address: 'Kingston, Jamaica',
  tagline: 'Find clarity and support with Serenity by LuKaria',
  footerBlurb:
    "Jamaica's virtual physician-guided mental health care. Confidential consultations and education for emotional wellbeing—island-wide.",
};

/** Digits only for tel: / wa.me links. */
export function digitsOnly(value) {
  return String(value || '').replace(/\D/g, '');
}

export function toTelHref(phone) {
  const digits = digitsOnly(phone);
  if (!digits) return '';
  return `tel:+${digits}`;
}

export function toWhatsAppHref(whatsappOrPhone) {
  let digits = digitsOnly(whatsappOrPhone);
  if (!digits) return '';
  if (digits.length === 10 && digits.startsWith('876')) {
    digits = `1${digits}`;
  }
  return `https://wa.me/${digits}`;
}

export function parseSiteBranding(raw) {
  if (!raw) return { ...DEFAULT_SITE_BRANDING };
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return {
      phone: String(parsed.phone ?? DEFAULT_SITE_BRANDING.phone).trim(),
      whatsapp: String(parsed.whatsapp ?? DEFAULT_SITE_BRANDING.whatsapp).trim(),
      email: String(parsed.email ?? DEFAULT_SITE_BRANDING.email).trim(),
      address: String(parsed.address ?? DEFAULT_SITE_BRANDING.address).trim(),
      tagline: String(parsed.tagline ?? DEFAULT_SITE_BRANDING.tagline).trim(),
      footerBlurb: String(
        parsed.footerBlurb ?? DEFAULT_SITE_BRANDING.footerBlurb
      ).trim(),
    };
  } catch {
    return { ...DEFAULT_SITE_BRANDING };
  }
}

/** Public/API view with derived link hrefs. */
export function toSiteBrandingPublicView(config) {
  const c = parseSiteBranding(config);
  const whatsappSource = c.whatsapp || c.phone;
  return {
    ...c,
    phoneTel: toTelHref(c.phone),
    whatsappHref: toWhatsAppHref(whatsappSource),
    emailHref: c.email ? `mailto:${c.email}` : '',
  };
}
