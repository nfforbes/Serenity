import { NextResponse } from 'next/server';
import {
  getAppointmentsCollection,
  APPOINTMENT_STATUSES,
  toAppointmentView,
} from '../../../../lib/appointments';
import { sendOutboundMail } from '../../../../lib/outbound-mail';
import { appBaseUrl } from '../../../../lib/settings';

export const dynamic = 'force-dynamic';

function authorizeCron(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return { ok: false, error: 'CRON_SECRET is not configured' };
  }
  const auth = request.headers.get('authorization') || '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  const headerSecret = request.headers.get('x-cron-secret') || '';
  if (bearer === secret || headerSecret === secret) {
    return { ok: true };
  }
  return { ok: false, error: 'Unauthorized' };
}

function formatWhen(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('en-US', {
    timeZone: 'America/Jamaica',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * GET or POST /api/cron/appointment-reminders
 * Secured by CRON_SECRET. Sends ~24h (and optional ~1h) email reminders.
 */
async function runReminders() {
  const collection = await getAppointmentsCollection();
  const now = new Date();

  const windows = [
    {
      key: 'h24',
      label: '24 hours',
      min: new Date(now.getTime() + 23 * 60 * 60 * 1000),
      max: new Date(now.getTime() + 25 * 60 * 60 * 1000),
    },
    {
      key: 'h1',
      label: '1 hour',
      min: new Date(now.getTime() + 50 * 60 * 1000),
      max: new Date(now.getTime() + 70 * 60 * 1000),
    },
  ];

  const results = { sent: 0, skipped: 0, errors: [] };

  for (const window of windows) {
    const docs = await collection
      .find({
        status: APPOINTMENT_STATUSES.SCHEDULED,
        startTime: { $gte: window.min, $lte: window.max },
        [`remindersSent.${window.key}`]: { $ne: true },
        patientEmail: { $exists: true, $ne: null },
      })
      .toArray();

    for (const doc of docs) {
      const view = toAppointmentView(doc);
      if (!view.patientEmail) {
        results.skipped += 1;
        continue;
      }

      const joinLine = view.meetingUrl
        ? `<p><a href="${view.meetingUrl}">Join your visit</a></p>`
        : '';
      const portalLine = `<p><a href="${appBaseUrl()}/appointments">Manage appointments</a></p>`;

      try {
        await sendOutboundMail({
          to: view.patientEmail,
          subject: `Reminder: your Serenity appointment in ${window.label}`,
          htmlBody: `
            <p>Hi ${view.patientName || 'there'},</p>
            <p>This is a reminder that you have an appointment scheduled for:</p>
            <p><strong>${formatWhen(view.startTime)}</strong></p>
            <p>${view.eventTypeName || view.providerName || 'Consultation'}</p>
            ${joinLine}
            ${portalLine}
            <p>— Serenity by LuKaria</p>
          `,
        });

        await collection.updateOne(
          { _id: doc._id },
          {
            $set: {
              [`remindersSent.${window.key}`]: true,
              updatedAt: new Date().toISOString(),
            },
          }
        );
        results.sent += 1;
      } catch (err) {
        results.errors.push({
          id: doc._id.toString(),
          window: window.key,
          error: err.message,
        });
      }
    }
  }

  return results;
}

export async function GET(request) {
  const auth = authorizeCron(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }
  try {
    const results = await runReminders();
    return NextResponse.json({ success: true, ...results });
  } catch (error) {
    console.error('[cron reminders]', error);
    return NextResponse.json(
      { error: 'Reminder job failed', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  return GET(request);
}
