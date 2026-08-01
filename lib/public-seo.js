/** Shared SEO values for server-rendered metadata (mirrors client SEO component). */
export const SITE_URL = 'https://serenity.lukariagroup.com';

/** Site-wide default title — primary keyword first (homepage + fallbacks). */
export const SITE_DEFAULT_TITLE =
  'Mental Health Jamaica — Virtual Physician Care | Serenity by LuKaria';

/** Meta description: Jamaica, physician-supervised, CTA; ~155 chars for SERPs. */
export const SITE_DEFAULT_DESCRIPTION =
  'Physician-guided mental health care in Jamaica — depression, anxiety, bipolar disorder, schizophrenia support, and suicide prevention resources. Book a free virtual consultation with Serenity by LuKaria.';

/** Titles omit trailing " | Serenity by LuKaria" — root layout template adds it once. */
export const routeMetadata = {
  about: {
    title: 'About Us - Doctor-Guided Mental Health Care',
    description:
      'Meet Dr. Kadria Fairclough. Serenity by LuKaria offers physician-guided virtual mental health care across Jamaica—compassionate support for mood, anxiety, and related concerns.',
    keywords: [
      'Dr. Kadria Fairclough',
      'mental health Jamaica',
      'doctor-guided mental health',
      'virtual mental health Jamaica',
      'depression anxiety care Jamaica',
      'telehealth Jamaica',
    ],
    path: '/about',
  },
  faq: {
    title: 'Mental Health FAQ Jamaica — Common Questions',
    description:
      'Answers to common questions about virtual mental health care in Jamaica—consultations, depression, anxiety, and how Serenity by LuKaria supports patients.',
    keywords: [
      'mental health FAQ Jamaica',
      'depression anxiety questions',
      'virtual mental health FAQ',
      'doctor-guided care FAQ',
      'Dr. Kadria Fairclough',
    ],
    path: '/faq',
  },
  contact: {
    title: 'Contact Us | Mental Health Care Jamaica',
    description:
      'Contact Serenity by LuKaria for mental health care in Jamaica. Registered office Kingston. Ask about virtual consultations and program enrollment.',
    keywords: [
      'contact mental health clinic Jamaica',
      'mental health consultation Jamaica',
      'telehealth Jamaica contact',
      'Dr. Kadria Fairclough',
    ],
    path: '/contact',
  },
  info: {
    title: 'Pricing | Mental Health Care Jamaica',
    description:
      'Transparent pricing for physician-guided mental health care in Jamaica. Learn what Serenity by LuKaria virtual consultations include.',
    keywords: [
      'mental health pricing Jamaica',
      'virtual therapy consultation cost',
      'doctor-guided mental health pricing',
      'Dr. Kadria Fairclough',
    ],
    path: '/info',
  },
  ads: {
    title: 'Mental Health Jamaica | Doctor-Guided Virtual Care',
    description:
      'Physician-guided mental health care in Jamaica. Confidential virtual consultations. Schedule your free consultation today.',
    keywords: [
      'mental health Jamaica',
      'doctor-guided mental health',
      'virtual mental health care',
      'depression anxiety Jamaica',
      'Dr. Kadria Fairclough',
    ],
    path: '/ads',
  },
  blog: {
    title: 'Blog | Mental Health Jamaica',
    description:
      'Mental health insights from Serenity by LuKaria—practical guidance on emotional wellbeing, coping, and virtual care in Jamaica.',
    keywords: [
      'mental health blog Jamaica',
      'depression anxiety tips',
      'wellbeing insights',
      'Dr. Kadria Fairclough',
    ],
    path: '/blog',
  },
  privacyPolicy: {
    title: 'Privacy Policy | Mental Health Care Jamaica',
    description:
      'Privacy policy for Serenity by LuKaria mental health care in Jamaica. How we protect your health information for doctor-guided virtual care.',
    keywords: [
      'privacy policy',
      'HIPAA compliance',
      'mental health privacy',
      'patient privacy Jamaica',
      'telehealth privacy',
      'Dr. Kadria Fairclough',
    ],
    path: '/privacy-policy',
  },
  terms: {
    title: 'Terms and Conditions | Mental Health Care Jamaica',
    description:
      'Terms and conditions for Serenity by LuKaria mental health care in Jamaica. Your rights and responsibilities for doctor-guided telehealth services.',
    keywords: [
      'terms and conditions',
      'mental health agreement',
      'patient terms Jamaica',
      'telehealth terms',
      'Dr. Kadria Fairclough',
    ],
    path: '/terms',
  },
  mentalHealth: {
    title: 'Mental Health Jamaica | Virtual Physician Care',
    description:
      'Physician-guided mental health care in Jamaica with Serenity by LuKaria. Virtual consultations for adults seeking support with mood, anxiety, and related concerns.',
    keywords: [
      'mental health Jamaica',
      'virtual mental health care',
      'doctor-guided mental health',
      'telehealth mental health Jamaica',
      'Dr. Kadria Fairclough',
    ],
    path: '/mental-health',
  },
  depression: {
    title: 'Depression Support Jamaica | Virtual Care',
    description:
      'Learn about depression symptoms and physician-guided virtual care in Jamaica at Serenity by LuKaria. Book a free consultation.',
    keywords: [
      'depression Jamaica',
      'depression treatment virtual',
      'mental health depression care',
      'Dr. Kadria Fairclough',
    ],
    path: '/depression',
  },
  anxiety: {
    title: 'Anxiety Support Jamaica | Virtual Care',
    description:
      'Physician-guided virtual support for anxiety in Jamaica. Understand symptoms and next steps with Serenity by LuKaria.',
    keywords: [
      'anxiety Jamaica',
      'anxiety disorder virtual care',
      'panic anxiety help Jamaica',
      'Dr. Kadria Fairclough',
    ],
    path: '/anxiety',
  },
  bipolarDisorder: {
    title: 'Bipolar Disorder Jamaica | Education & Care',
    description:
      'Education and physician-guided virtual consultations for bipolar disorder in Jamaica at Serenity by LuKaria.',
    keywords: [
      'bipolar disorder Jamaica',
      'bipolar care virtual',
      'mood disorder Jamaica',
      'Dr. Kadria Fairclough',
    ],
    path: '/bipolar-disorder',
  },
  schizophrenia: {
    title: 'Schizophrenia Support Jamaica | Virtual Care',
    description:
      'Education and physician-guided virtual consultations related to schizophrenia in Jamaica at Serenity by LuKaria.',
    keywords: [
      'schizophrenia Jamaica',
      'schizophrenia support',
      'psychosis education Jamaica',
      'Dr. Kadria Fairclough',
    ],
    path: '/schizophrenia',
  },
  suicidePrevention: {
    title: 'Suicide Prevention Resources Jamaica',
    description:
      'Suicide prevention information, crisis guidance, and pathways to physician-guided support in Jamaica. If in danger, call 119.',
    keywords: [
      'suicide prevention Jamaica',
      'crisis resources Jamaica',
      'mental health crisis help',
      'Dr. Kadria Fairclough',
    ],
    path: '/suicide-prevention',
  },
  testimonials: {
    title: 'Patient Testimonials | Mental Health Jamaica',
    description:
      'Read anonymized patient testimonials from Serenity by LuKaria about physician-guided mental health care in Jamaica.',
    keywords: [
      'mental health testimonials Jamaica',
      'virtual care reviews',
      'Serenity by LuKaria testimonials',
      'Dr. Kadria Fairclough',
    ],
    path: '/testimonials',
  },
};

export function buildPageMetadata(config) {
  const url = `${SITE_URL}${config.path}`;
  return {
    title: config.title,
    description: config.description,
    keywords: config.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: config.title,
      description: config.description,
      url,
      siteName: 'Serenity by LuKaria',
      locale: 'en_JM',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: config.title,
      description: config.description,
    },
  };
}
