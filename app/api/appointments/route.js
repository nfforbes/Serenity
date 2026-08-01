import { NextResponse } from 'next/server';
import { getApiSession } from '../../../lib/api-auth';
import {
  listAppointmentsForPatient,
  getAppointmentsCollection,
  migrateLegacyAppointments,
  patientHasUpcomingAppointment,
} from '../../../lib/appointments';

export const dynamic = 'force-dynamic';

/**
 * GET /api/appointments — upcoming + history for the logged-in patient
 */
export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await getAppointmentsCollection();
    migrateLegacyAppointments().catch(() => {});

    const patientId = session.user.sub;
    const { upcoming, history, all } = await listAppointmentsForPatient(patientId);
    const hasUpcoming = await patientHasUpcomingAppointment(patientId);

    return NextResponse.json({
      success: true,
      upcoming,
      history,
      appointments: all,
      hasUpcoming,
    });
  } catch (error) {
    console.error('[appointments] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load appointments', details: error.message },
      { status: 500 }
    );
  }
}
