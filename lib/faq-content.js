import { getSetting, setSetting } from './settings';
import { ensureSerenitiSpelling, ensureSerenitiSpellingDeep } from './brand';

export const FAQ_CONTENT_SETTING_KEY = 'faq_content';

function newId(prefix = 'faq') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const DEFAULT_FAQ_CONTENT = {
  pageTitle: 'Frequently Asked Questions',
  seoTitle: 'Mental Health FAQ Jamaica — Common Questions',
  seoDescription:
    'Answers to common questions about virtual mental health care in Jamaica—consultations, depression, anxiety, and how Serenitì by LuKaria supports patients.',
  introParagraphs: [
    "If you're thinking about reaching out for mental health support, it's natural to have questions. Here you'll find answers about how physician-guided virtual care works at Serenitì by LuKaria, what to expect from a consultation, and how we support people experiencing depression or anxiety in Jamaica.",
    'Our team wants you to feel comfortable asking questions and making decisions about your care. We put your safety first, explain your options before you decide how to proceed, and talk honestly about what you can expect.',
    'Choose a topic below and tap any question to read the answer. These FAQs are for general education. For advice specific to you or for other non-urgent questions, please speak with us during a scheduled visit.',
  ],
  note: 'If you need emergency help in Jamaica, call 110 for an ambulance or 119 for the police.',
  tabs: [
    {
      id: 'care',
      label: 'Virtual care',
      glpAliases: ['care', 'virtual', 'consultation'],
      footerNote:
        'Serenitì by LuKaria is not an emergency service. If you are in immediate danger, call 119 or go to the nearest emergency department.',
      items: [
        {
          id: 'care-what',
          question: 'What is Serenitì by LuKaria mental health care?',
          answer:
            'We offer personalized virtual consultations for adults in Jamaica seeking support with mental health concerns such as depression, anxiety, bipolar disorder, and related issues. Care may include education, lifestyle guidance, therapy referrals, and medication when clinically appropriate.',
        },
        {
          id: 'care-how',
          question: 'How do virtual consultations work?',
          answer:
            'You book a time, complete a brief intake, and meet by secure video. Your clinician reviews history, discusses options, and outlines next steps—including follow-up when needed.',
        },
        {
          id: 'care-emergency',
          question: 'Can I use Serenitì in a mental health emergency?',
          answer:
            'No. If you are in immediate danger or actively suicidal, call local emergency services (119 in Jamaica) or go to the nearest emergency department. See our Suicide Prevention page for additional guidance.',
        },
      ],
    },
    {
      id: 'depression-anxiety',
      label: 'Depression & anxiety',
      glpAliases: ['depression', 'anxiety'],
      footerNote:
        'Educational answers only—your clinician will personalize recommendations.',
      items: [
        {
          id: 'dep-signs',
          question: 'What are common signs of depression?',
          answer:
            'Persistent low mood, loss of interest, changes in sleep or appetite, fatigue, difficulty concentrating, feelings of worthlessness, or thoughts that life is not worth living. Only a clinician can assess your situation.',
        },
        {
          id: 'anx-signs',
          question: 'What are common signs of anxiety?',
          answer:
            'Constant worry, restlessness, panic symptoms, muscle tension, sleep trouble, or avoidance that interferes with daily life. Virtual care can help you understand options and next steps.',
        },
        {
          id: 'dep-treatment',
          question: 'What treatments might be discussed?',
          answer:
            'Depending on your needs: skills and lifestyle supports, therapy partnerships, medication when appropriate, and structured follow-up. Decisions are made with you after a clinical review.',
        },
      ],
    },
    {
      id: 'serious-conditions',
      label: 'Bipolar & schizophrenia',
      glpAliases: ['bipolar', 'schizophrenia'],
      footerNote:
        'Serious symptoms may require urgent in-person evaluation—seek emergency care when safety is at risk.',
      items: [
        {
          id: 'bipolar-what',
          question: 'What is bipolar disorder?',
          answer:
            'Bipolar disorder involves shifts in mood, energy, and activity that can include depressive lows and elevated or irritable highs. Accurate history and medical guidance help support safer long-term care.',
        },
        {
          id: 'sz-what',
          question: 'What is schizophrenia?',
          answer:
            'Schizophrenia is a serious mental health condition that can affect thinking, perception, and daily functioning. Early engagement with clinical care improves outcomes. Family members often seek education and next-step guidance first.',
        },
      ],
    },
  ],
};

function normalizeItem(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const question = String(raw.question || '').trim();
  const answer = String(raw.answer || '').trim();
  if (!question || !answer) return null;
  return {
    id: String(raw.id || '').trim() || newId(`q${index}`),
    question,
    answer,
  };
}

function normalizeAliases(raw) {
  const fromTopic = Array.isArray(raw?.topicAliases) ? raw.topicAliases : [];
  const fromGlp = Array.isArray(raw?.glpAliases) ? raw.glpAliases : [];
  const merged = [...fromTopic, ...fromGlp]
    .map((a) => String(a || '').trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(merged)];
}

function normalizeTab(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const label = String(raw.label || '').trim();
  if (!label) return null;
  const items = Array.isArray(raw.items)
    ? raw.items.map((item, i) => normalizeItem(item, i)).filter(Boolean)
    : [];
  const aliases = normalizeAliases(raw);
  return {
    id: String(raw.id || '').trim() || newId(`tab${index}`),
    label,
    /** Kept for backward compatibility; also used as topicAliases for ?topic= */
    glpAliases: aliases,
    topicAliases: aliases,
    footerNote: String(raw.footerNote || '').trim(),
    items,
  };
}

export function parseFaqContent(raw) {
  if (!raw) return structuredClone(DEFAULT_FAQ_CONTENT);
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const introParagraphs = Array.isArray(parsed.introParagraphs)
      ? parsed.introParagraphs.map((p) => String(p || '').trim()).filter(Boolean)
      : DEFAULT_FAQ_CONTENT.introParagraphs;
    const tabs = Array.isArray(parsed.tabs)
      ? parsed.tabs.map((t, i) => normalizeTab(t, i)).filter(Boolean)
      : [];
    return {
      pageTitle: String(parsed.pageTitle || DEFAULT_FAQ_CONTENT.pageTitle).trim()
        || DEFAULT_FAQ_CONTENT.pageTitle,
      seoTitle: String(parsed.seoTitle || DEFAULT_FAQ_CONTENT.seoTitle).trim()
        || DEFAULT_FAQ_CONTENT.seoTitle,
      seoDescription: String(
        parsed.seoDescription || DEFAULT_FAQ_CONTENT.seoDescription
      ).trim() || DEFAULT_FAQ_CONTENT.seoDescription,
      introParagraphs: introParagraphs.length
        ? introParagraphs
        : [...DEFAULT_FAQ_CONTENT.introParagraphs],
      note: String(parsed.note ?? DEFAULT_FAQ_CONTENT.note).trim(),
      tabs: tabs.length ? tabs : structuredClone(DEFAULT_FAQ_CONTENT.tabs),
    };
  } catch {
    return structuredClone(DEFAULT_FAQ_CONTENT);
  }
}

/** Only migrate when stored tabs are the old GLP medication FAQ structure. */
function looksLikeLegacyGlpFaq(content) {
  const tabs = content?.tabs || [];
  if (!tabs.length) return false;
  const legacyIds = new Set(['tirzepatide', 'semaglutide']);
  return tabs.some((t) => legacyIds.has(String(t.id || '').toLowerCase()));
}

export async function getFaqContent() {
  const doc = await getSetting(FAQ_CONTENT_SETTING_KEY);
  if (!doc?.value) {
    await setSetting(FAQ_CONTENT_SETTING_KEY, JSON.stringify(DEFAULT_FAQ_CONTENT));
    return structuredClone(DEFAULT_FAQ_CONTENT);
  }
  const parsed = parseFaqContent(doc.value);
  // One-time rebrand: replace stored GLP/weight-loss FAQ with mental health defaults.
  if (looksLikeLegacyGlpFaq(parsed)) {
    await setSetting(FAQ_CONTENT_SETTING_KEY, JSON.stringify(DEFAULT_FAQ_CONTENT));
    return structuredClone(DEFAULT_FAQ_CONTENT);
  }
  // One-time: refresh prior FAQ intro/note copy.
  const introBlob = (parsed.introParagraphs || []).join(' ');
  if (
    introBlob.includes('Welcome to the Serenit') ||
    introBlob.includes('Welcome to the Serenity') ||
    parsed.note ===
      'Mental health needs are individual; your clinician will recommend what is appropriate for your health profile.'
  ) {
    const next = {
      ...parsed,
      introParagraphs: [...DEFAULT_FAQ_CONTENT.introParagraphs],
      note: DEFAULT_FAQ_CONTENT.note,
    };
    await setSetting(FAQ_CONTENT_SETTING_KEY, JSON.stringify(next));
    return next;
  }
  // Keep brand spelling Serenitì in stored FAQ copy.
  const spelled = ensureSerenitiSpellingDeep(parsed);
  if (JSON.stringify(spelled) !== JSON.stringify(parsed)) {
    await setSetting(FAQ_CONTENT_SETTING_KEY, JSON.stringify(spelled));
    return spelled;
  }
  return parsed;
}

export async function saveFaqContent(updates = {}) {
  const next = ensureSerenitiSpellingDeep(parseFaqContent(updates));
  if (!next.tabs.length) {
    throw new Error('At least one FAQ tab is required');
  }
  for (const tab of next.tabs) {
    if (!tab.items.length) {
      throw new Error(`Tab "${tab.label}" needs at least one question`);
    }
  }
  await setSetting(FAQ_CONTENT_SETTING_KEY, JSON.stringify(next));
  return next;
}

/** Flat list of Q&A for schema.org FAQPage */
export function faqContentToMainEntity(content) {
  const parsed = parseFaqContent(content);
  const entities = [];
  for (const tab of parsed.tabs) {
    for (const item of tab.items) {
      entities.push({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer.replace(/\n+/g, ' ').trim(),
        },
      });
    }
  }
  return entities;
}
