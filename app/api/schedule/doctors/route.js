import { NextResponse } from 'next/server';
import { getApiSession } from '../../../../lib/api-auth';
import { listBookableDoctors } from '../../../../lib/doctor-calendar';
import {
  getCalendarConfig,
  getBookableAppointmentTypes,
  toAppointmentTypesPublicView,
} from '../../../../lib/calendar-config';

export const dynamic = 'force-dynamic';

/**
 * GET /api/schedule/doctors — doctors + appointment types for patient booking
 */
export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const doctors = await listBookableDoctors();
    const bookable = doctors.filter((d) => d.bookable);
    const org = await getCalendarConfig();
    const appointmentTypes = toAppointmentTypesPublicView(org);
    const hasTypes = getBookableAppointmentTypes(org).length > 0;
    const orgBookable = Boolean(org.apiToken) && hasTypes;

    return NextResponse.json({
      success: true,
      doctors: bookable,
      appointmentTypes,
      // If no per-doctor calendars are ready, fall back to org calendar
      allowOrgFallback: bookable.length === 0 && orgBookable,
      orgLabel: org.bookingLabel || 'Clinic calendar',
    });
  } catch (error) {
    console.error('[schedule/doctors]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to list doctors' },
      { status: 500 }
    );
  }
}
