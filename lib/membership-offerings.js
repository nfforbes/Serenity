import { getSetting, setSetting } from './settings';

export const MEMBERSHIP_OFFERINGS_KEY = 'membership_offerings';

export const DEFAULT_MEMBERSHIP_OFFERINGS = [
  {
    id: 'flex',
    name: 'Serenitì Sustain Flex',
    commitment: 'Month-to-Month Membership',
    description:
      'Ideal for patients who are newly transitioning from active weight loss and would benefit from closer monitoring during the early maintenance phase.',
    includes: [
      'Monthly physician review',
      'Monthly nutrition support',
      'Monthly group coaching session',
      'Medication management and refill coordination',
      'Serenitì Team support',
      'No long-term commitment',
    ],
    bestFor:
      'Patients who want maximum flexibility and frequent check-ins while establishing long-term stability.',
    priceDisplay: '',
    highlighted: false,
    active: true,
    sortOrder: 0,
  },
  {
    id: 'quarterly',
    name: 'Serenitì Sustain Quarterly',
    commitment: '3-Month Commitment',
    description:
      'Designed for patients who have demonstrated early weight stability and are ready for a more structured maintenance experience.',
    includes: [
      'Regular physician reviews',
      'Monthly nutrition support',
      'Monthly group coaching sessions',
      'Ongoing medication management',
      'Serenitì Team support',
      'Quarterly laboratory monitoring',
    ],
    bestFor: 'Patients seeking a balance of accountability, convenience, and value.',
    priceDisplay: '',
    highlighted: true,
    active: true,
    sortOrder: 1,
  },
  {
    id: 'complete',
    name: 'Serenitì Sustain Complete',
    commitment: '6-Month Commitment',
    description:
      'Our most comprehensive and cost-effective maintenance option for patients with established weight stability who are focused on long-term success.',
    includes: [
      'Scheduled physician reviews throughout the program',
      'Monthly nutrition support',
      'Monthly group coaching sessions',
      'Ongoing medication management',
      'Serenitì Team support',
      'Interval laboratory monitoring',
      'End-of-program review and future planning',
    ],
    bestFor:
      'Patients who want a streamlined, long-term maintenance plan with continued professional guidance and support.',
    priceDisplay: '',
    highlighted: false,
    active: true,
    sortOrder: 2,
  },
];

function normalizeOffering(raw, index = 0) {
  const includes = Array.isArray(raw?.includes)
    ? raw.includes.map((x) => String(x)).filter(Boolean)
    : String(raw?.includes || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

  return {
    id: String(raw?.id || `offering-${index + 1}`),
    name: String(raw?.name || '').trim() || `Offering ${index + 1}`,
    commitment: String(raw?.commitment || '').trim(),
    description: String(raw?.description || '').trim(),
    includes,
    bestFor: String(raw?.bestFor || '').trim(),
    priceDisplay: String(raw?.priceDisplay || '').trim(),
    /** Numeric amount for online checkout (optional). */
    priceAmount: (() => {
      if (raw?.priceAmount == null || raw.priceAmount === '') return null;
      const n = Number(raw.priceAmount);
      return Number.isFinite(n) && n > 0 ? n : null;
    })(),
    highlighted: Boolean(raw?.highlighted),
    active: raw?.active !== false,
    sortOrder: typeof raw?.sortOrder === 'number' ? raw.sortOrder : index,
  };
}

export function parseMembershipOfferings(raw) {
  if (!raw) return DEFAULT_MEMBERSHIP_OFFERINGS.map((o, i) => normalizeOffering(o, i));
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const list = Array.isArray(parsed) ? parsed : parsed?.offerings;
    if (!Array.isArray(list) || !list.length) {
      return DEFAULT_MEMBERSHIP_OFFERINGS.map((o, i) => normalizeOffering(o, i));
    }
    return list.map((o, i) => normalizeOffering(o, i)).sort((a, b) => a.sortOrder - b.sortOrder);
  } catch {
    return DEFAULT_MEMBERSHIP_OFFERINGS.map((o, i) => normalizeOffering(o, i));
  }
}

export async function getMembershipOfferings({ activeOnly = false } = {}) {
  const doc = await getSetting(MEMBERSHIP_OFFERINGS_KEY);
  if (!doc?.value) {
    await setSetting(MEMBERSHIP_OFFERINGS_KEY, JSON.stringify(DEFAULT_MEMBERSHIP_OFFERINGS));
    return activeOnly
      ? DEFAULT_MEMBERSHIP_OFFERINGS.filter((o) => o.active)
      : DEFAULT_MEMBERSHIP_OFFERINGS.map((o, i) => normalizeOffering(o, i));
  }
  const offerings = parseMembershipOfferings(doc.value);
  return activeOnly ? offerings.filter((o) => o.active) : offerings;
}

export async function saveMembershipOfferings(offerings) {
  const list = (Array.isArray(offerings) ? offerings : []).map((o, i) =>
    normalizeOffering(o, i)
  );
  await setSetting(MEMBERSHIP_OFFERINGS_KEY, JSON.stringify(list));
  return list;
}
