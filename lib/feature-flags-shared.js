/** Ordered catalog for admin UI + docs. All default ON. */
export const FEATURE_FLAG_DEFS = [
  {
    key: 'weightLogging',
    label: 'Weight logging',
    description: 'Patient weight / measurements tracker.',
  },
  {
    key: 'medicationTracker',
    label: 'Medication tracker',
    description: 'Patient medication logging and reminders.',
  },
  {
    key: 'mealTracker',
    label: 'Meal tracker',
    description: 'Meal logging and barcode scanner.',
  },
  {
    key: 'sideEffects',
    label: 'Side effects',
    description: 'Patient side-effect reports and admin review.',
  },
  {
    key: 'membership',
    label: 'Membership area',
    description: 'Membership area content and offerings.',
  },
  {
    key: 'labResults',
    label: 'Lab results',
    description: 'Patient lab result uploads and viewing.',
  },
  {
    key: 'consentForms',
    label: 'Consent forms',
    description: 'Patient consent forms portal.',
  },
  {
    key: 'checkout',
    label: 'Online payments / checkout',
    description: 'Card checkout (also requires Payments settings enabled).',
  },
  {
    key: 'blog',
    label: 'Blog',
    description: 'Public blog and admin blog management.',
  },
  {
    key: 'videos',
    label: 'Videos',
    description: 'Patient videos page.',
  },
  {
    key: 'whatsappWidget',
    label: 'WhatsApp widget',
    description: 'Floating WhatsApp button on the public site.',
  },
];

export const DEFAULT_FEATURE_FLAGS = Object.fromEntries(
  FEATURE_FLAG_DEFS.map(({ key }) => [key, true])
);

/** Path prefix → feature key (longest match wins when checking). */
export const PATH_FEATURE_FLAGS = {
  '/weight-logging': 'weightLogging',
  '/medication-tracker': 'medicationTracker',
  '/meal-tracker': 'mealTracker',
  '/barcode-scanner': 'mealTracker',
  '/side-effects': 'sideEffects',
  '/admin/side-effects': 'sideEffects',
  '/membership': 'membership',
  '/lab-results': 'labResults',
  '/consent-forms': 'consentForms',
  '/checkout': 'checkout',
  '/blog': 'blog',
  '/admin/blog': 'blog',
  '/videos': 'videos',
};

export function parseFeatureFlags(raw) {
  const base = { ...DEFAULT_FEATURE_FLAGS };
  if (!raw) return base;
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!parsed || typeof parsed !== 'object') return base;
    for (const key of Object.keys(DEFAULT_FEATURE_FLAGS)) {
      if (typeof parsed[key] === 'boolean') {
        base[key] = parsed[key];
      }
    }
    return base;
  } catch {
    return base;
  }
}

/** Resolve feature key for a pathname, or null if ungated. */
export function featureKeyForPath(pathname) {
  if (!pathname) return null;
  const path = String(pathname).split('?')[0];
  let best = null;
  let bestLen = -1;
  for (const [prefix, key] of Object.entries(PATH_FEATURE_FLAGS)) {
    if (path === prefix || path.startsWith(`${prefix}/`)) {
      if (prefix.length > bestLen) {
        best = key;
        bestLen = prefix.length;
      }
    }
  }
  return best;
}
