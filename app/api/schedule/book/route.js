import { NextResponse } from 'next/server';
import { getApiSession } from '../../../../lib/api-auth';
import { getCalendarConfigForDoctor } from '../../../../lib/doctor-calendar';
import {
  getCalendarConfig,
  resolveAppointmentType,
  applyAppointmentTypeToConfig,
} from '../../../../lib/calendar-config';
import {
  resolveEventTypeUri,
  createEventInvitee,
  calendlyUuidFromUri,
  getEvent,
} from '../../../../lib/calendly';
import {
  upsertFromCalendly,
  APPOINTMENT_STATUSES,
  toAppointmentView,
} from '../../../../lib/appointments';

export const dynamic = 'force-dynamic';

/**
 * POST /api/schedule/book
 * Body: { startTime, timezone?, doctorId?, appointmentTypeId? }
 */
export async function POST(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const startTime = body.startTime || body.start_time;
    const timezone = body.timezone || 'America/Jamaica';
    const doctorId = body.doctorId || null;
    const appointmentTypeId = body.appointmentTypeId || null;

    if (!startTime) {
      return NextResponse.json({ error: 'startTime is required' }, { status: 400 });
    }

    const doctorConfig = await getCalendarConfigForDoctor(doctorId);
    const orgConfig = await getCalendarConfig();
    const appointmentType = resolveAppointmentType(orgConfig, appointmentTypeId);
    if (!appointmentType) {
      return NextResponse.json(
        {
          error: appointmentTypeId
            ? 'Unknown or disabled appointment type.'
            : 'Select an appointment type. Configure types under System Settings → Calendar.',
        },
        { status: appointmentTypeId ? 400 : 503 }
      );
    }
    const config = applyAppointmentTypeToConfig(doctorConfig, appointmentType);

    if (!config.apiToken) {
      return NextResponse.json(
        {
          error: doctorId
            ? 'This doctor does not have a Calendly API token configured (and no org fallback token).'
            : 'Calendly API token is required. Configure System Settings → Calendar or a doctor calendar.',
        },
        { status: 503 }
      );
    }

    const email = session.user.email;
    if (!email) {
      return NextResponse.json(
        { error: 'Your account does not have an email address for booking.' },
        { status: 400 }
      );
    }

    const eventTypeUri = await resolveEventTypeUri(config);
    const inviteeResource = await createEventInvitee({
      eventTypeUri,
      startTime,
      invitee: {
        name: session.user.name || email,
        email,
        timezone,
      },
      tracking: {
        utm_source: 'serenity',
        utm_medium: 'portal',
        utm_campaign: 'schedule_api',
        utm_content: doctorId || 'org',
        utm_term: appointmentType.id,
      },
      token: config.apiToken,
    });

    const inviteeUri = inviteeResource?.uri || null;
    let eventUri =
      inviteeResource?.event ||
      inviteeResource?.scheduled_event?.uri ||
      null;
    if (typeof eventUri === 'object' && eventUri?.uri) {
      eventUri = eventUri.uri;
    }

    let start = inviteeResource?.scheduled_event?.start_time || startTime;
    let end = inviteeResource?.scheduled_event?.end_time || null;
    let meetingUrl =
      inviteeResource?.scheduled_event?.location?.join_url ||
      inviteeResource?.scheduled_event?.location?.location ||
      null;
    let eventTypeName =
      inviteeResource?.scheduled_event?.name ||
      inviteeResource?.event_type?.name ||
      appointmentType.name ||
      null;

    if (eventUri && (!end || !meetingUrl)) {
      try {
        const eventRes = await getEvent(eventUri);
        const scheduled = eventRes?.resource || eventRes;
        start = start || scheduled?.start_time;
        end = end || scheduled?.end_time;
        meetingUrl =
          meetingUrl ||
          scheduled?.location?.join_url ||
          scheduled?.location?.location ||
          null;
        eventTypeName = eventTypeName || scheduled?.name || null;
      } catch (err) {
        console.warn('[schedule/book] getEvent enrichment failed:', err.message);
      }
    }

    const { doc } = await upsertFromCalendly({
      patientId: session.user.sub,
      patientEmail: email.toLowerCase(),
      patientName: session.user.name || null,
      doctorId: config.doctorId || null,
      providerName: config.doctorName || eventTypeName || 'Calendly',
      calendlyEventUri: eventUri,
      calendlyInviteeUri: inviteeUri,
      calendlyEventUuid: calendlyUuidFromUri(eventUri),
      startTime: start,
      endTime: end,
      status: APPOINTMENT_STATUSES.SCHEDULED,
      meetingUrl,
      cancelUrl: inviteeResource?.cancel_url || null,
      rescheduleUrl: inviteeResource?.reschedule_url || null,
      timezone,
      eventTypeName: eventTypeName || appointmentType.name,
      rawWebhook: {
        source: 'schedule_api',
        invitee: inviteeResource,
        doctorId,
        appointmentTypeId: appointmentType.id,
      },
    });

    return NextResponse.json({
      success: true,
      appointment: toAppointmentView(doc),
      inviteeUri,
      eventUri,
      doctorId: config.doctorId,
      appointmentTypeId: appointmentType.id,
    });
  } catch (error) {
    console.error('[schedule/book]', error);
    return NextResponse.json(
      {
        error: error.message || 'Failed to book appointment',
        details: error.data || undefined,
      },
      { status: error.status && error.status < 500 ? error.status : 500 }
    );
  }
}
