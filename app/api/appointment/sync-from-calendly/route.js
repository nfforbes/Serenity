import { NextResponse } from 'next/server';
import { getApiSession } from '../../../../lib/api-auth';
import {
  upsertFromCalendly,
  APPOINTMENT_STATUSES,
  toAppointmentView,
} from '../../../../lib/appointments';
import {
  calendlyUuidFromUri,
  getEvent,
  getInvitee,
} from '../../../../lib/calendly';
import { getCalendarConfig } from '../../../../lib/calendar-config';

export const dynamic = 'force-dynamic';

/**
 * POST /api/appointment/sync-from-calendly
 * Backup sync when embed fires calendly.event_scheduled before webhook arrives.
 */
export async function POST(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    let event = body?.event || body?.payload?.event || {};
    let invitee = body?.invitee || body?.payload?.invitee || {};

    // Calendly sometimes sends only URIs as strings
    if (typeof event === 'string') {
      event = { uri: event };
    }
    if (typeof invitee === 'string') {
      invitee = { uri: invitee };
    }

    let eventUri = event.uri || null;
    let inviteeUri = invitee.uri || null;
    if (!inviteeUri && !eventUri) {
      return NextResponse.json(
        { error: 'Missing Calendly event/invitee data' },
        { status: 400 }
      );
    }

    let startTime = event.start_time || null;
    let endTime = event.end_time || null;
    let meetingUrl = event.location?.join_url || null;
    let cancelUrl = invitee.cancel_url || null;
    let rescheduleUrl = invitee.reschedule_url || null;
    let timezone = invitee.timezone || event.timezone || null;
    let eventTypeName = event.name || null;
    let email = invitee.email || session.user.email || null;
    let name = invitee.name || session.user.name || null;

    const config = await getCalendarConfig();
    if (config.apiToken && eventUri && (!startTime || !invitee.email)) {
      try {
        const eventUuid = calendlyUuidFromUri(eventUri);
        const eventRes = await getEvent(eventUri);
        const scheduled = eventRes?.resource || eventRes;
        startTime = startTime || scheduled?.start_time || null;
        endTime = endTime || scheduled?.end_time || null;
        meetingUrl =
          meetingUrl ||
          scheduled?.location?.join_url ||
          scheduled?.location?.location ||
          null;
        eventTypeName = eventTypeName || scheduled?.name || null;
        timezone = timezone || scheduled?.event_guests?.[0]?.timezone || timezone;

        if (inviteeUri) {
          const inviteeUuid = calendlyUuidFromUri(inviteeUri);
          const invRes = await getInvitee(eventUuid, inviteeUuid);
          const inv = invRes?.resource || invRes;
          email = inv?.email || email;
          name = inv?.name || name;
          cancelUrl = inv?.cancel_url || cancelUrl;
          rescheduleUrl = inv?.reschedule_url || rescheduleUrl;
          timezone = inv?.timezone || timezone;
        }
      } catch (err) {
        console.warn('[sync-from-calendly] enrich via API failed:', err.message);
      }
    }

    const { doc } = await upsertFromCalendly({
      patientId: session.user.sub,
      patientEmail: email,
      patientName: name,
      calendlyEventUri: eventUri,
      calendlyInviteeUri: inviteeUri,
      calendlyEventUuid: calendlyUuidFromUri(eventUri),
      startTime,
      endTime,
      status: APPOINTMENT_STATUSES.SCHEDULED,
      meetingUrl,
      cancelUrl,
      rescheduleUrl,
      timezone,
      eventTypeName,
      providerName: eventTypeName || 'Calendly',
      rawWebhook: body,
    });

    return NextResponse.json({
      success: true,
      appointment: toAppointmentView(doc),
    });
  } catch (error) {
    console.error('[sync-from-calendly] error:', error);
    return NextResponse.json(
      { error: 'Failed to sync appointment', details: error.message },
      { status: 500 }
    );
  }
}
