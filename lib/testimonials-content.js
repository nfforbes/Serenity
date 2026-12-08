import { getSetting, setSetting } from './settings';
import { ensureSerenitiSpelling } from './brand';

export const TESTIMONIALS_SETTING_KEY = 'testimonials_content';

function newId(prefix = 't') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const SELECTION_MODES = ['random', 'specific', 'combined'];

/** Defaults: page off until an admin enables it. */
export const DEFAULT_TESTIMONIALS_CONTENT = {
  enabled: false,
  displayCount: 3,
  /** random | specific | combined */
  selectionMode: 'random',
  /** Ordered IDs for specific / combined modes */
  featuredIds: [],
  items: [
    {
      id: 't-default-1',
      quote:
        'I finally felt heard. The plan was clear and follow-ups helped me stay consistent.',
      author: 'Shared with patient consent',
      active: true,
    },
    {
      id: 't-default-2',
      quote:
        'Virtual visits fit my schedule. Having a physician oversee progress made me feel safe.',
      author: 'Shared with patient consent',
      active: true,
    },
    {
      id: 't-default-3',
      quote:
        'Professional and compassionate care. I now understand my options and what sustainable progress looks like.',
      author: 'Shared with patient consent',
      active: true,
    },
  ],
};

function normalizeItem(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const quote = String(raw.quote || '').trim();
  if (!quote) return null;
  return {
    id: String(raw.id || '').trim() || newId(`t${index}`),
    quote: ensureSerenitiSpelling(quote),
    author:
      ensureSerenitiSpelling(
        String(raw.author || raw.source || '').trim() || 'Shared with patient consent'
      ),
    active: raw.active !== false,
  };
}

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function parseTestimonialsContent(raw) {
  const base = structuredClone(DEFAULT_TESTIMONIALS_CONTENT);
  if (!raw) return base;
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!parsed || typeof parsed !== 'object') return base;

    const items = Array.isArray(parsed.items)
      ? parsed.items.map((item, i) => normalizeItem(item, i)).filter(Boolean)
      : base.items;

    const mode = SELECTION_MODES.includes(parsed.selectionMode)
      ? parsed.selectionMode
      : base.selectionMode;

    const displayCount = Math.max(
      1,
      Math.min(50, Number.parseInt(parsed.displayCount, 10) || base.displayCount)
    );

    const itemIds = new Set(items.map((i) => i.id));
    const featuredIds = Array.isArray(parsed.featuredIds)
      ? parsed.featuredIds.map((id) => String(id || '').trim()).filter((id) => itemIds.has(id))
      : [];

    return {
      enabled: parsed.enabled === true,
      displayCount,
      selectionMode: mode,
      featuredIds,
      items,
    };
  } catch {
    return base;
  }
}

export async function getTestimonialsContent() {
  const doc = await getSetting(TESTIMONIALS_SETTING_KEY);
  if (!doc?.value) {
    await setSetting(
      TESTIMONIALS_SETTING_KEY,
      JSON.stringify(DEFAULT_TESTIMONIALS_CONTENT)
    );
    return structuredClone(DEFAULT_TESTIMONIALS_CONTENT);
  }
  return parseTestimonialsContent(doc.value);
}

export async function saveTestimonialsContent(updates = {}) {
  const existing = await getTestimonialsContent();
  const next = parseTestimonialsContent({ ...existing, ...updates });
  await setSetting(TESTIMONIALS_SETTING_KEY, JSON.stringify(next));
  return next;
}

/**
 * Pick testimonials for the public page based on admin selection settings.
 */
export function selectPublicTestimonials(content) {
  const cfg = parseTestimonialsContent(content);
  if (!cfg.enabled) {
    return { enabled: false, items: [] };
  }

  const active = cfg.items.filter((i) => i.active);
  if (!active.length) {
    return { enabled: false, items: [] };
  }

  const count = Math.min(cfg.displayCount, active.length);
  const byId = new Map(active.map((i) => [i.id, i]));
  const featured = cfg.featuredIds.map((id) => byId.get(id)).filter(Boolean);
  const featuredSet = new Set(featured.map((i) => i.id));
  const rest = active.filter((i) => !featuredSet.has(i.id));

  let picked = [];
  if (cfg.selectionMode === 'specific') {
    picked = featured.slice(0, count);
  } else if (cfg.selectionMode === 'combined') {
    picked = [...featured];
    const pool = shuffle(rest);
    while (picked.length < count && pool.length) {
      picked.push(pool.shift());
    }
    picked = picked.slice(0, count);
  } else {
    picked = shuffle(active).slice(0, count);
  }

  return {
    enabled: true,
    items: picked.map(({ id, quote, author }) => ({ id, quote, author })),
  };
}

export function toAdminTestimonialsView(content) {
  return parseTestimonialsContent(content);
}
