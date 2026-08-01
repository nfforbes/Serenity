import { getSession } from '@auth0/nextjs-auth0';
import { NextResponse } from 'next/server';
import {
  getAppointmentsCollection,
  findUpcomingForPatient,
  patientHasUpcomingAppointment,
  migrateLegacyAppointments,
  toAppointmentView,
} from '../../../../lib/appointments';

export const dynamic = 'force-dynamic';

// GET /api/appointment/check - Check if patient has an upcoming appointment
export async function GET() {
  try {
    const session = await getSession();

    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.sub;
    await getAppointmentsCollection();
    migrateLegacyAppointments().catch(() => {});

    const upcoming = await findUpcomingForPatient(userId);
    const hasUpcoming = upcoming.length > 0;
    const primary = upcoming[0] || null;

    // Legacy fallback: one-doc-per-user still marked scheduled without startTime
    let legacyScheduled = false;
    let legacyDetails = null;
    if (!hasUpcoming) {
      const collection = await getAppointmentsCollection();
      const legacy = await collection.findOne({
        userId,
        isScheduled: true,
        status: { $nin: ['canceled', 'cancelled'] },
      });
      if (legacy) {
        const view = toAppointmentView(legacy);
        if (
          !view.startTime ||
          new Date(view.startTime) >= new Date() ||
          view.status === 'scheduled'
        ) {
          legacyScheduled = true;
          legacyDetails = {
            _id: view.id,
            time: legacy.time || null,
            length: legacy.length || null,
            date: view.startTime || legacy.date || null,
            provider: view.providerName || 'Default Provider',
            type: view.eventTypeName || 'consultation',
            rescheduleRequested: view.rescheduleRequested,
            rescheduleRequestedAt: view.rescheduleRequestedAt,
            meetingUrl: view.meetingUrl,
            rescheduleUrl: view.rescheduleUrl,
            cancelUrl: view.cancelUrl,
          };
        }
      }
    }

    const isScheduled = hasUpcoming || legacyScheduled;
    const appointmentDetails = primary
      ? {
          _id: primary.id,
          time: primary.startTime
            ? new Date(primary.startTime).toLocaleTimeString('en-CA', {
                timeZone: 'America/Jamaica',
                hour: '2-digit',
                minute: '2-digit',
              })
            : null,
          length:
            primary.startTime && primary.endTime
              ? String(
                  Math.round(
                    (new Date(primary.endTime) - new Date(primary.startTime)) /
                      (1000 * 60)
                  )
                )
              : null,
          date: primary.startTime,
          provider: primary.providerName || 'Default Provider',
          type: primary.eventTypeName || 'consultation',
          rescheduleRequested: primary.rescheduleRequested,
          rescheduleRequestedAt: primary.rescheduleRequestedAt,
          meetingUrl: primary.meetingUrl,
          rescheduleUrl: primary.rescheduleUrl,
          cancelUrl: primary.cancelUrl,
        }
      : legacyDetails;

    return NextResponse.json({
      success: true,
      data: {
        isScheduled,
        scheduledAt: isScheduled
          ? primary?.startTime || legacyDetails?.date || new Date().toISOString()
          : null,
        appointmentDetails: isScheduled ? appointmentDetails : null,
        status: isScheduled ? 'scheduled' : 'not_scheduled',
        checkedAt: new Date().toISOString(),
        userId,
        source: hasUpcoming ? 'calendly' : legacyScheduled ? 'legacy' : 'not_found',
        upcomingCount: upcoming.length,
        hasUpcoming: await patientHasUpcomingAppointment(userId),
        rescheduleRequested: appointmentDetails?.rescheduleRequested || false,
        rescheduleRequestedAt: appointmentDetails?.rescheduleRequestedAt || null,
      },
    });
  } catch (error) {
    console.error('Error checking appointment configuration:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to check appointment configuration',
        details: error.message,
      },
      { status: 500 }
    );
  }
}

// POST /api/appointment/check - legacy update (kept for compatibility)
export async function POST(request) {
  try {
    const body = await request.json();
    const session = await getSession();

    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const {
      isScheduled,
      appointmentTime,
      appointmentLength,
      appointmentDate,
      appointmentProvider,
      appointmentType,
    } = body;
    const userId = session.user.sub;

    const appointmentsCollection = await getAppointmentsCollection();

    const appointmentDocument = {
      userId,
      patientId: userId,
      patientEmail: session.user.email,
      patientName: session.user.name,
      isScheduled: isScheduled || false,
      time: appointmentTime,
      length: appointmentLength,
      date: appointmentDate,
      provider: appointmentProvider || 'Default Provider',
      providerName: appointmentProvider || 'Default Provider',
      type: appointmentType || 'consultation',
      eventTypeName: appointmentType || 'consultation',
      startTime: appointmentDate ? new Date(appointmentDate) : null,
      scheduledAt: isScheduled
        ? appointmentDate || new Date().toISOString()
        : null,
      status: isScheduled ? 'scheduled' : 'not_scheduled',
      updatedAt: new Date().toISOString(),
      userEmail: session.user.email,
      userName: session.user.name,
      legacy: true,
    };

    const result = await appointmentsCollection.updateOne(
      { userId, calendlyInviteeUri: { $exists: false } },
      {
        $set: appointmentDocument,
        $setOnInsert: { createdAt: new Date().toISOString() },
      },
      { upsert: true }
    );

    return NextResponse.json({
      success: true,
      data: {
        isScheduled: appointmentDocument.isScheduled,
        scheduledAt: appointmentDocument.scheduledAt,
        appointmentDetails: {
          time: appointmentDocument.time,
          length: appointmentDocument.length,
          date: appointmentDocument.date,
          provider: appointmentDocument.provider,
          type: appointmentDocument.type,
        },
        status: appointmentDocument.status,
        updatedAt: appointmentDocument.updatedAt,
        userId,
        dbOperation: result.upsertedCount > 0 ? 'inserted' : 'updated',
      },
      message:
        result.upsertedCount > 0
          ? 'Appointment created successfully'
          : 'Appointment updated successfully',
    });
  } catch (error) {
    console.error('Error updating appointment configuration:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to update appointment configuration',
        details: error.message,
      },
      { status: 500 }
    );
  }
}
