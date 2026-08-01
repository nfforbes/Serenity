import { NextResponse } from 'next/server';
import {
  getApiSession,
  hasAdminOrDoctorRole,
} from '../../../../lib/api-auth';
import {
  listAppointmentsAdmin,
  getAppointmentsCollection,
  migrateLegacyAppointments,
  syncAppointmentsFromCalendly,
} from '../../../../lib/appointments';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/appointments?filter=upcoming|today|canceled|no_show|history|all&sync=1
 */
export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await getAppointmentsCollection();
    migrateLegacyAppointments().catch(() => {});

    const { searchParams } = new URL(request.url);
    const filter = searchParams.get('filter') || 'upcoming';
    const doctorId = searchParams.get('doctorId') || null;
    const shouldSync =
      searchParams.get('sync') === '1' || searchParams.get('sync') === 'true';

    let sync = null;
    if (shouldSync) {
      try {
        sync = await syncAppointmentsFromCalendly();
      } catch (err) {
        console.warn('[admin appointments] Calendly sync failed:', err.message);
        sync = { error: err.message };
      }
    }

    const appointments = await listAppointmentsAdmin({ filter, doctorId });

    return NextResponse.json({
      success: true,
      filter,
      appointments,
      count: appointments.length,
      sync,
    });
  } catch (error) {
    console.error('[admin appointments] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load appointments', details: error.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/appointments — sync from Calendly then return upcoming list
 */
export async function POST(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sync = await syncAppointmentsFromCalendly();
    const appointments = await listAppointmentsAdmin({ filter: 'upcoming' });

    return NextResponse.json({
      success: true,
      sync,
      appointments,
      count: appointments.length,
    });
  } catch (error) {
    console.error('[admin appointments] POST sync error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to sync appointments' },
      { status: 500 }
    );
  }
}
