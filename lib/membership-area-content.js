import { getSetting, setSetting } from './settings';
import { ensureSerenitiSpellingDeep } from './brand';

export const MEMBERSHIP_AREA_CONTENT_KEY = 'membership_area_content';

function newId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const DEFAULT_MEMBERSHIP_AREA_CONTENT = {
  tabs: [
    {
      id: 'partnerships',
      label: 'Partnerships',
      description:
        'As a member, you get access to preferred providers that complement your care plan and help you stay consistent between consultations.',
      active: true,
      sortOrder: 0,
      showVideoLibrary: false,
      sections: [
        {
          id: 'meal-prep',
          title: 'Meal Prep and Delivery',
          description:
            'Save time and reduce decision fatigue with trusted meal partners focused on portion-conscious, high-protein, nutrient-balanced options.\n\n• Ready-to-eat and family-style plans for busy schedules\n• Menus aligned with weight management and blood sugar goals\n• Member-only offers and onboarding support where available',
          sortOrder: 0,
          items: [
            {
              id: 'nutrimotion',
              title: 'NutriMotion: serving Kingston, St. Andrew and Portmore',
              description: '@nutri.motion\nContact: Malik 876-428-2339',
              imageUrl: '',
              linkUrl: '',
              active: true,
              sortOrder: 0,
            },
            {
              id: 'pirates-dock',
              title: 'Pirates Dock Bar & Grill: serving Westmoreland',
              description: '@piratesdock\nContact: Gary 876-572-4902',
              imageUrl: '',
              linkUrl: '',
              active: true,
              sortOrder: 1,
            },
          ],
        },
        {
          id: 'fitness',
          title: 'Fitness/Personal Trainer (Coming Soon)',
          description:
            'Build strength, improve energy, and preserve lean mass with trainers who understand lifestyle medicine and sustainable progress.\n\n• Beginner-friendly and low-impact coaching options\n• Home, gym, and virtual session formats\n• Programs tailored to your current goals and mobility level',
          sortOrder: 1,
          items: [],
        },
      ],
    },
    {
      id: 'referral',
      label: 'Referral Program',
      description: 'The Serenitì Circle: “Your personalized path to lasting results.”\n\nReferral program details:',
      active: true,
      sortOrder: 1,
      showVideoLibrary: false,
      sections: [
        {
          id: 'referral-tiers',
          title: '',
          description: '',
          sortOrder: 0,
          items: [
            {
              id: 'select',
              title: 'Serenitì Select',
              description:
                'Successful referral of 1 client\n\n- JMD$5500 account credit applied to a medication refill or sample meal option.',
              imageUrl: '',
              linkUrl: '',
              active: true,
              sortOrder: 0,
            },
            {
              id: 'signature',
              title: 'Serenitì Signature',
              description:
                'Successful referral of 3 clients\n\n- Serenitì Select benefits.\n- Complimentary full day meal prep sample.\n- Early access to new programs, formulations, or services.',
              imageUrl: '',
              linkUrl: '',
              active: true,
              sortOrder: 1,
            },
            {
              id: 'signature-plus',
              title: 'Serenitì Signature Plus',
              description:
                'Successful referral of 6 clients\n\n- Serenitì Signature benefits.\n- 5% monthly treatment discount (ongoing while status is maintained).\n- Special perks for friends - 50% discount on consult fee.',
              imageUrl: '',
              linkUrl: '',
              active: true,
              sortOrder: 2,
            },
          ],
        },
      ],
    },
    {
      id: 'tips',
      label: 'Tips and Advice',
      description: 'Small, repeatable habits drive the biggest long-term wins.',
      active: true,
      sortOrder: 2,
      showVideoLibrary: true,
      sections: [],
    },
  ],
};

function normalizeItem(raw, index = 0) {
  return {
    id: String(raw?.id || newId('item')),
    title: String(raw?.title || '').trim(),
    description: String(raw?.description || '').trim(),
    imageUrl: String(raw?.imageUrl || '').trim(),
    linkUrl: String(raw?.linkUrl || '').trim(),
    active: raw?.active !== false,
    sortOrder: Number.isFinite(Number(raw?.sortOrder)) ? Number(raw.sortOrder) : index,
  };
}

function normalizeSection(raw, index = 0) {
  const items = (Array.isArray(raw?.items) ? raw.items : [])
    .map((item, i) => normalizeItem(item, i))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((item, i) => ({ ...item, sortOrder: i }));

  return {
    id: String(raw?.id || newId('section')),
    title: String(raw?.title || '').trim(),
    description: String(raw?.description || '').trim(),
    sortOrder: Number.isFinite(Number(raw?.sortOrder)) ? Number(raw.sortOrder) : index,
    items,
  };
}

function normalizeTab(raw, index = 0) {
  const sections = (Array.isArray(raw?.sections) ? raw.sections : [])
    .map((section, i) => normalizeSection(section, i))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((section, i) => ({ ...section, sortOrder: i }));

  return {
    id: String(raw?.id || newId('tab')),
    label: String(raw?.label || '').trim() || `Tab ${index + 1}`,
    description: String(raw?.description || '').trim(),
    active: raw?.active !== false,
    sortOrder: Number.isFinite(Number(raw?.sortOrder)) ? Number(raw.sortOrder) : index,
    showVideoLibrary: Boolean(raw?.showVideoLibrary),
    sections,
  };
}

export function parseMembershipAreaContent(raw) {
  let parsed = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return structuredClone(DEFAULT_MEMBERSHIP_AREA_CONTENT);
    }
  }

  const tabsSource = Array.isArray(parsed?.tabs)
    ? parsed.tabs
    : Array.isArray(parsed)
      ? parsed
      : null;

  if (!tabsSource) {
    return structuredClone(DEFAULT_MEMBERSHIP_AREA_CONTENT);
  }

  const tabs = tabsSource
    .map((tab, i) => normalizeTab(tab, i))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((tab, i) => ({ ...tab, sortOrder: i }));

  return { tabs };
}

export async function getMembershipAreaContent({ activeOnly = false } = {}) {
  const doc = await getSetting(MEMBERSHIP_AREA_CONTENT_KEY);
  const parsed = parseMembershipAreaContent(doc?.value);
  const content = ensureSerenitiSpellingDeep(parsed);
  if (JSON.stringify(content) !== JSON.stringify(parsed)) {
    await setSetting(MEMBERSHIP_AREA_CONTENT_KEY, JSON.stringify(content));
  }
  if (!activeOnly) return content;

  return {
    tabs: content.tabs
      .filter((tab) => tab.active)
      .map((tab) => ({
        ...tab,
        sections: tab.sections.map((section) => ({
          ...section,
          items: section.items.filter((item) => item.active),
        })),
      })),
  };
}

export async function saveMembershipAreaContent(payload) {
  const content = ensureSerenitiSpellingDeep(parseMembershipAreaContent(payload));
  await setSetting(MEMBERSHIP_AREA_CONTENT_KEY, JSON.stringify(content));
  return content;
}

export { newId as newMembershipAreaId };
