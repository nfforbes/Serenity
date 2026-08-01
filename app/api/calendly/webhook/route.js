import { NextResponse } from 'next/server';
import { getCalendarConfig } from '../../../../lib/calendar-config';
import {
  verifyCalendlyWebhookSignature,
  parseCalendlyWebhookPayload,
} from '../../../../lib/calendly';
import {
  upsertFromCalendly,
  markAppointmentCanceled,
  APPOINTMENT_STATUSES,
  getAppointmentsCollection,
  migrateLegacyAppointments,
} from '../../../../lib/appointments';
import { getUserByEmail } from '../../../../lib/users';

export const dynamic = 'force-dynamic';

/**
 * Calendly webhooks: invitee.created / invitee.canceled
 * POST /api/calendly/webhook
 */
export async function POST(request) {
  try {
    const rawBody = await request.text();
    const signature =
      request.headers.get('calendly-webhook-signature') ||
      request.headers.get('Calendly-Webhook-Signature');

    const config = await getCalendarConfig();
    const verified = verifyCalendlyWebhookSignature(
      rawBody,
      signature,
      config.webhookSigningKey
    );
    if (!verified.ok) {
      console.warn('[calendly webhook] signature failed:', verified.error);
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    let payload;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    // Ensure indexes / migrate once casually
    await getAppointmentsCollection();
    migrateLegacyAppointments().catch(() => {});

    const parsed = parseCalendlyWebhookPayload(payload);
    const eventName = parsed.eventName || payload?.event;

    if (eventName === 'invitee.created') {
      let patientId = null;
      if (parsed.email) {
        const user = await getUserByEmail(parsed.email);
        patientId = user?.userId || null;
      }

      const { doc } = await upsertFromCalendly({
        patientId,
        patientEmail: parsed.email,
        patientName: parsed.name,
        calendlyEventUri: parsed.eventUri,
        calendlyInviteeUri: parsed.inviteeUri,
        calendlyEventUuid: parsed.eventUuid,
        startTime: parsed.startTime,
        endTime: parsed.endTime,
        status: APPOINTMENT_STATUSES.SCHEDULED,
        meetingUrl: parsed.meetingUrl,
        cancelUrl: parsed.cancelUrl,
        rescheduleUrl: parsed.rescheduleUrl,
        timezone: parsed.timezone,
        eventTypeName: parsed.eventTypeName,
        providerName: parsed.eventTypeName || 'Calendly',
        rawWebhook: payload,
      });

      return NextResponse.json({
        success: true,
        action: 'created',
        appointmentId: doc?._id?.toString(),
      });
    }

    if (eventName === 'invitee.canceled') {
      const filter = parsed.inviteeUri
        ? { calendlyInviteeUri: parsed.inviteeUri }
        : parsed.eventUuid
          ? { calendlyEventUuid: parsed.eventUuid }
          : null;

      if (!filter) {
        return NextResponse.json(
          { success: false, error: 'No invitee/event identifier' },
          { status: 400 }
        );
      }

      const doc = await markAppointmentCanceled(filter);
      // If no prior create, still upsert as canceled
      if (!doc && parsed.inviteeUri) {
        await upsertFromCalendly({
          patientId: parsed.email
            ? (await getUserByEmail(parsed.email))?.userId || null
            : null,
          patientEmail: parsed.email,
          patientName: parsed.name,
          calendlyEventUri: parsed.eventUri,
          calendlyInviteeUri: parsed.inviteeUri,
          calendlyEventUuid: parsed.eventUuid,
          startTime: parsed.startTime,
          endTime: parsed.endTime,
          status: APPOINTMENT_STATUSES.CANCELED,
          meetingUrl: parsed.meetingUrl,
          cancelUrl: parsed.cancelUrl,
          rescheduleUrl: parsed.rescheduleUrl,
          timezone: parsed.timezone,
          eventTypeName: parsed.eventTypeName,
          rawWebhook: payload,
        });
      }

      return NextResponse.json({ success: true, action: 'canceled' });
    }

    return NextResponse.json({
      success: true,
      action: 'ignored',
      event: eventName,
    });
  } catch (error) {
    console.error('[calendly webhook] error:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed', details: error.message },
      { status: 500 }
    );
  }
}
