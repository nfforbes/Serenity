import BookPageClient from './BookPageClient';
import { listPublicBookingDoctors } from '../../lib/doctor-calendar';
import { SITE_URL } from '../../lib/public-seo';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Book an Appointment',
  description:
    'Choose a Serenitì by LuKaria clinician and book your virtual mental health consultation in Jamaica.',
  alternates: { canonical: `${SITE_URL}/book` },
};

export default async function BookPage() {
  let doctors = [];
  let orgFallback = null;
  try {
    const payload = await listPublicBookingDoctors();
    doctors = Array.isArray(payload.doctors) ? payload.doctors : [];
    orgFallback = payload.orgFallback || null;
  } catch (err) {
    console.error('[book page]', err?.message || err);
  }

  return <BookPageClient doctors={doctors} orgFallback={orgFallback} />;
}
