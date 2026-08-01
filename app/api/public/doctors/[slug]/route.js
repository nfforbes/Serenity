import { NextResponse } from 'next/server';
import { getPublishedDoctorBySlug } from '../../../../../lib/doctor-profile';

export const dynamic = 'force-dynamic';

/**
 * GET /api/public/doctors/[slug]
 */
export async function GET(_request, context) {
  try {
    const params = await context.params;
    const slug = params?.slug ? decodeURIComponent(params.slug) : '';
    const doctor = await getPublishedDoctorBySlug(slug);
    if (!doctor) {
      return NextResponse.json({ error: 'Doctor not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, doctor });
  } catch (error) {
    console.error('[public/doctors/slug] GET', error);
    return NextResponse.json(
      { error: 'Failed to load doctor' },
      { status: 500 }
    );
  }
}
