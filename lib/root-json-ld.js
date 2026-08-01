import { LOCATIONS, OFFICE_OPENING_HOURS_SCHEMA } from './business';
import { getOrganizationSameAs, getPhysicianSameAs } from './seo-constants';
import { SITE_DEFAULT_DESCRIPTION, SITE_URL } from './public-seo';
import { getSiteBranding } from './site-branding';
import { digitsOnly } from './site-branding-shared';
import {
  getContactPageContent,
  toPublicContactLocations,
} from './contact-page-content';

/**
 * Global @graph for root layout <head> — WebSite, Organization, MedicalClinic (weight-loss clinic),
 * Physician (YMYL). Crawlers receive this on every page HTML response.
 */
const DEFAULT_PHYSICIAN_SAME_AS = [
  'https://www.instagram.com/thekadriafairclough',
  'https://jm.linkedin.com/in/kadria-fairclough-stone',
];

export async function getRootSchemaGraph() {
  const orgSameAs = getOrganizationSameAs();
  const physicianSameAsFromEnv = getPhysicianSameAs();
  const physicianSameAs =
    physicianSameAsFromEnv.length > 0 ? physicianSameAsFromEnv : DEFAULT_PHYSICIAN_SAME_AS;

  let telephone = '+1-876-290-3659';
  let email = 'serenity@lukariagroup.com';
  let locations = LOCATIONS;
  try {
    const branding = await getSiteBranding();
    const digits = digitsOnly(branding.phone);
    if (digits) telephone = `+${digits}`;
    if (branding.email) email = branding.email;
  } catch {
    /* defaults */
  }
  try {
    const contact = await getContactPageContent();
    const publicLocs = toPublicContactLocations(contact);
    if (publicLocs.length) locations = publicLocs;
  } catch {
    /* defaults from business.js */
  }

  return [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: 'Serenity by LuKaria',
      description: SITE_DEFAULT_DESCRIPTION,
      publisher: { '@id': `${SITE_URL}/#organization` },
      about: { '@id': `${SITE_URL}/#medicalClinic` },
      inLanguage: 'en-JM',
      potentialAction: [
        {
          '@type': 'ReserveAction',
          name: 'Book a free consultation',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: 'https://calendly.com/kadriaf-lukariagroup/30min',
            actionPlatform: [
              'http://schema.org/DesktopWebPlatform',
              'http://schema.org/MobileWebPlatform',
            ],
          },
        },
        {
          '@type': 'ContactAction',
          name: 'Contact Serenity by LuKaria',
          target: `${SITE_URL}/contact`,
        },
      ],
    },
    {
      '@type': 'ImageObject',
      '@id': `${SITE_URL}/#logo`,
      url: `${SITE_URL}/images/Lukaria_logo.png`,
      width: 1200,
      height: 630,
    },
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'Serenity by LuKaria',
      url: SITE_URL,
      logo: { '@id': `${SITE_URL}/#logo` },
      contactPoint: {
        '@type': 'ContactPoint',
        telephone,
        contactType: 'customer service',
        areaServed: 'JM',
        availableLanguage: 'English',
        email,
      },
      ...(orgSameAs.length ? { sameAs: orgSameAs } : {}),
    },
    ...locations.map((loc, index) => ({
      '@type': ['MedicalBusiness', 'MedicalClinic', 'MedicalOrganization'],
      '@id': `${SITE_URL}/#medicalClinic${index === 0 ? '' : index + 1}`,
      name: `Serenity by LuKaria - ${loc.name}`,
      alternateName: 'LuKaria Mental Health Care',
      description: SITE_DEFAULT_DESCRIPTION,
      url: SITE_URL,
      telephone,
      email,
      priceRange: '$$',
      image: { '@id': `${SITE_URL}/#logo` },
      logo: { '@id': `${SITE_URL}/#logo` },
      ...(loc.mapUrl ? { hasMap: loc.mapUrl } : {}),
      address: {
        '@type': 'PostalAddress',
        streetAddress: loc.address?.streetAddress || '',
        addressLocality: loc.address?.addressLocality || '',
        addressRegion: loc.address?.addressRegion || '',
        addressCountry: loc.address?.addressCountry || 'JM',
      },
      areaServed: { '@type': 'Country', name: 'Jamaica' },
      openingHoursSpecification: OFFICE_OPENING_HOURS_SCHEMA,
      keywords:
        'mental health Jamaica, depression, anxiety, bipolar disorder, schizophrenia, physician-guided virtual care',
      medicalSpecialty: [
        { '@type': 'MedicalSpecialty', name: 'Psychiatry' },
        { '@type': 'MedicalSpecialty', name: 'Mental Health' },
      ],
      availableService: [
        {
          '@type': 'MedicalTherapy',
          name: 'Virtual mental health consultations',
          description:
            'Physician-guided telehealth consultations for depression, anxiety, bipolar disorder, schizophrenia education, and related mental health concerns across Jamaica.',
        },
        {
          '@type': 'MedicalTherapy',
          name: 'Suicide prevention education & care pathways',
          description:
            'Education, crisis guidance pointers, and non-emergency physician consultations to support safety planning and ongoing mental health care.',
        },
      ],
      founder: { '@id': `${SITE_URL}/#physician` },
      employee: { '@id': `${SITE_URL}/#physician` },
      parentOrganization: { '@id': `${SITE_URL}/#organization` },
      ...(loc.mapUrl ? { sameAs: [loc.mapUrl] } : {}),
    })),
    {
      '@type': 'Physician',
      '@id': `${SITE_URL}/#physician`,
      name: 'Dr. Kadria Fairclough',
      givenName: 'Kadria',
      familyName: 'Fairclough',
      honorificPrefix: 'Dr.',
      jobTitle: 'Physician & Founder',
      medicalSpecialty: [
        { '@type': 'MedicalSpecialty', name: 'Mental Health' },
        { '@type': 'MedicalSpecialty', name: 'Psychiatry' },
      ],
      credential: ['BSc', 'BMedSci', 'MBBS', 'LMCC'],
      worksFor: { '@id': `${SITE_URL}/#organization` },
      description:
        'Dr. Kadria Fairclough is a licensed physician with over 15 years of experience helping patients achieve their health and wellness goals. She founded Serenity by LuKaria to deliver compassionate, physician-guided mental health care virtually across Jamaica.',
      knowsAbout: [
        'Mental health',
        'Depression',
        'Anxiety',
        'Bipolar disorder',
        'Schizophrenia',
        'Suicide prevention',
        'Telehealth',
        'Lifestyle medicine',
        'Jamaica',
      ],
      url: `${SITE_URL}/about`,
      sameAs: physicianSameAs,
    },
  ];
}
