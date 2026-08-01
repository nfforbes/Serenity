import Link from 'next/link';
import { listPublishedDoctorProfiles } from '../../../lib/doctor-profile';
import { SITE_URL } from '../../../lib/public-seo';
import DoctorsIndexClient from './DoctorsIndexClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Our Doctors',
  description:
    'Meet the physicians at Serenity by LuKaria — physician-guided virtual mental health care in Jamaica.',
  alternates: { canonical: `${SITE_URL}/about/doctors` },
};

export default async function AboutDoctorsPage() {
  let doctors = [];
  try {
    doctors = await listPublishedDoctorProfiles();
  } catch (err) {
    console.error('[about/doctors]', err);
  }

  return <DoctorsIndexClient doctors={doctors} />;
}
