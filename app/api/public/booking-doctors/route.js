import { NextResponse } from 'next/server';
import { listPublicBookingDoctors } from '../../../../lib/doctor-calendar';

export const dynamic = 'force-dynamic';

/**
 * GET /api/public/booking-doctors — doctors with public booking links for /book
 */
export async function GET() {
  try {
    const payload = await listPublicBookingDoctors();
    return NextResponse.json({ success: true, ...payload });
  } catch (error) {
    console.error('[public/booking-doctors] GET', error);
    return NextResponse.json(
      { error: 'Failed to load booking options' },
      { status: 500 }
    );
  }
}
