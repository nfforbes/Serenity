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
  getEventTypeAvailableTimes,
} from '../../../../lib/calendly';

export const dynamic = 'force-dynamic';

/**
 * GET /api/schedule/availability?start=&end=&doctorId=&appointmentTypeId=
 */
export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const doctorId = searchParams.get('doctorId') || null;
    const appointmentTypeId = searchParams.get('appointmentTypeId') || null;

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

    const startParam = searchParams.get('start');
    const endParam = searchParams.get('end');

    const start = startParam ? new Date(startParam) : new Date();
    const end = endParam
      ? new Date(endParam)
      : new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return NextResponse.json({ error: 'Invalid start or end date' }, { status: 400 });
    }

    const maxEnd = new Date(start.getTime() + 31 * 24 * 60 * 60 * 1000);
    const cappedEnd = end > maxEnd ? maxEnd : end;

    const eventTypeUri = await resolveEventTypeUri(config);
    const slots = await getEventTypeAvailableTimes({
      eventTypeUri,
      startTime: start.toISOString(),
      endTime: cappedEnd.toISOString(),
      token: config.apiToken,
    });

    return NextResponse.json({
      success: true,
      doctorId: config.doctorId,
      doctorName: config.doctorName,
      appointmentTypeId: appointmentType.id,
      appointmentTypeName: appointmentType.name,
      eventTypeUri,
      start: start.toISOString(),
      end: cappedEnd.toISOString(),
      slots: slots.map((s) => ({
        startTime: s.start_time,
        status: s.status || 'available',
        inviteesRemaining: s.invitees_remaining ?? null,
      })),
    });
  } catch (error) {
    console.error('[schedule/availability]', error);
    return NextResponse.json(
      {
        error: error.message || 'Failed to load availability',
        details: error.data || undefined,
        requiredScopes: error.requiredScopes || error.data?.required_scopes || undefined,
      },
      { status: error.status && error.status < 500 ? error.status : 500 }
    );
  }
}
