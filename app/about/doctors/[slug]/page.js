import { notFound } from 'next/navigation';
import { getPublishedDoctorBySlug, listPublishedDoctorProfiles } from '../../../../lib/doctor-profile';
import { SITE_URL } from '../../../../lib/public-seo';
import DoctorPublicPageClient from './DoctorPublicPageClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const resolved = await params;
  const doctor = await getPublishedDoctorBySlug(resolved?.slug);
  if (!doctor) {
    return { title: 'Doctor not found' };
  }
  return {
    title: `${doctor.displayName}${doctor.title ? ` — ${doctor.title}` : ''}`,
    description:
      doctor.headline ||
      doctor.bio?.slice(0, 155) ||
      `${doctor.displayName} at Serenity by LuKaria`,
    alternates: { canonical: `${SITE_URL}/about/doctors/${doctor.slug}` },
    openGraph: {
      title: doctor.displayName,
      description: doctor.headline || undefined,
      images: doctor.photoUrl ? [doctor.photoUrl] : undefined,
    },
  };
}

export async function generateStaticParams() {
  try {
    const doctors = await listPublishedDoctorProfiles();
    return doctors.map((d) => ({ slug: d.slug }));
  } catch {
    return [];
  }
}

export default async function DoctorPublicPage({ params }) {
  const resolved = await params;
  const doctor = await getPublishedDoctorBySlug(resolved?.slug);
  if (!doctor) notFound();
  return <DoctorPublicPageClient doctor={doctor} />;
}
