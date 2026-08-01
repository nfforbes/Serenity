import { SITE_URL } from './public-seo';
import { getFaqContent, faqContentToMainEntity } from './faq-content';

/** FAQ main entities from CMS settings (falls back to defaults). */
export async function getFaqPageMainEntity() {
  const content = await getFaqContent();
  return faqContentToMainEntity(content);
}

export async function getFaqPageJsonLd() {
  const content = await getFaqContent();
  const mainEntity = faqContentToMainEntity(content);
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${SITE_URL}/faq#faqpage`,
    url: `${SITE_URL}/faq`,
    name: content.seoTitle || 'Mental health FAQ — Serenity by LuKaria',
    description:
      content.seoDescription ||
      'Answers to common questions about physician-guided virtual mental health care in Jamaica—depression, anxiety, bipolar disorder, schizophrenia support, and suicide prevention education. In a crisis, call 119.',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    mainEntity,
  };
}
