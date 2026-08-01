import { getFaqPageJsonLd } from '../../lib/faq-json-ld';

/** Server-rendered FAQ JSON-LD so validators and crawlers see it without waiting for client JS */
export default async function FaqJsonLd() {
  const jsonLd = await getFaqPageJsonLd();
  return (
    <script
      id="schema-faq-page"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
