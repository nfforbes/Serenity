import { NextResponse } from 'next/server';
import { getApiSession } from '../../../../../lib/api-auth';
import {
  getAppointmentById,
  markAppointmentCanceled,
  toAppointmentView,
  APPOINTMENT_STATUSES,
} from '../../../../../lib/appointments';
import { cancelInvitee, cancelEvent } from '../../../../../lib/calendly';
import { getCalendarConfig } from '../../../../../lib/calendar-config';

export const dynamic = 'force-dynamic';

/**
 * POST /api/appointments/[id]/cancel
 */
export async function POST(request, { params }) {
  try {
    const session = await getApiSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const doc = await getAppointmentById(id);
    if (!doc) {
      return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
    }

    const ownerId = doc.patientId || doc.userId;
    if (ownerId !== session.user.sub) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (doc.status === APPOINTMENT_STATUSES.CANCELED) {
      return NextResponse.json({
        success: true,
        appointment: toAppointmentView(doc),
        message: 'Already canceled',
      });
    }

    const body = await request.json().catch(() => ({}));
    const reason = body?.reason || 'Canceled by patient via Serenity portal';

    const config = await getCalendarConfig();
    let calendlyCanceled = false;
    let calendlyError = null;

    if (config.apiToken && (doc.calendlyInviteeUri || doc.calendlyEventUri)) {
      try {
        if (doc.calendlyEventUri && doc.calendlyInviteeUri) {
          await cancelInvitee({
            eventUriOrUuid: doc.calendlyEventUri,
            inviteeUriOrUuid: doc.calendlyInviteeUri,
            reason,
          });
        } else if (doc.calendlyEventUri) {
          await cancelEvent(doc.calendlyEventUri, reason);
        }
        calendlyCanceled = true;
      } catch (err) {
        calendlyError = err.message;
        console.warn('[appointments cancel] Calendly API failed:', err.message);
      }
    }

    const updated = await markAppointmentCanceled({ _id: doc._id });

    return NextResponse.json({
      success: true,
      appointment: toAppointmentView(updated),
      calendlyCanceled,
      calendlyError,
      cancelUrl: doc.cancelUrl || null,
      message: calendlyCanceled
        ? 'Appointment canceled'
        : calendlyError
          ? `Marked canceled locally. Calendly API: ${calendlyError}. You can also use the cancel link.`
          : 'Appointment marked canceled. Use cancelUrl if Calendly still shows it.',
    });
  } catch (error) {
    console.error('[appointments cancel] error:', error);
    return NextResponse.json(
      { error: 'Failed to cancel appointment', details: error.message },
      { status: 500 }
    );
  }
}
