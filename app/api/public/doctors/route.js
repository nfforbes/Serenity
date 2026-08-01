import { NextResponse } from 'next/server';
import { listPublishedDoctorProfiles } from '../../../../lib/doctor-profile';

export const dynamic = 'force-dynamic';

/**
 * GET /api/public/doctors — published doctor profiles for About section
 */
export async function GET() {
  try {
    const doctors = await listPublishedDoctorProfiles();
    return NextResponse.json({ success: true, doctors });
  } catch (error) {
    console.error('[public/doctors] GET', error);
    return NextResponse.json(
      { error: 'Failed to load doctors' },
      { status: 500 }
    );
  }
}
