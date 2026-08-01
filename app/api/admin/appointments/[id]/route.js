import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import {
  getApiSession,
  hasAdminOrDoctorRole,
} from '../../../../../lib/api-auth';
import {
  getAppointmentsCollection,
  toAppointmentView,
  APPOINTMENT_STATUSES,
} from '../../../../../lib/appointments';

export const dynamic = 'force-dynamic';

const ALLOWED = new Set(Object.values(APPOINTMENT_STATUSES));

/**
 * PATCH /api/admin/appointments/[id] — update status (e.g. no_show)
 */
export async function PATCH(request, { params }) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    }

    const body = await request.json();
    const status = body?.status;
    if (!ALLOWED.has(status)) {
      return NextResponse.json(
        { error: `status must be one of: ${[...ALLOWED].join(', ')}` },
        { status: 400 }
      );
    }

    const collection = await getAppointmentsCollection();
    await collection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          status,
          isScheduled: status === APPOINTMENT_STATUSES.SCHEDULED,
          updatedAt: new Date().toISOString(),
        },
      }
    );

    const doc = await collection.findOne({ _id: new ObjectId(id) });
    if (!doc) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      appointment: toAppointmentView(doc),
    });
  } catch (error) {
    console.error('[admin appointments PATCH]', error);
    return NextResponse.json(
      { error: 'Failed to update appointment', details: error.message },
      { status: 500 }
    );
  }
}
