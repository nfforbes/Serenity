import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole, hasAdminRole } from '../../../../../../lib/api-auth';
import { getUserById, toAdminUserView } from '../../../../../../lib/users';
import {
  saveDoctorCalendar,
  toDoctorCalendarAdminView,
} from '../../../../../../lib/doctor-calendar';
import { hasAnyRole, normalizeRoles } from '../../../../../../lib/roles';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/users/[userId]/calendar
 */
export async function GET(request, context) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const userId = params?.userId ? decodeURIComponent(params.userId) : null;
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Doctors may only edit their own calendar; Admins can edit any doctor
    if (!hasAdminRole(session.user) && session.user.sub !== userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const doc = await getUserById(userId);
    if (!doc) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    if (!hasAnyRole(normalizeRoles(doc.roles), ['Doctor'])) {
      return NextResponse.json(
        { error: 'User does not have the Doctor role' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      user: toAdminUserView(doc),
      calendar: toDoctorCalendarAdminView(doc.calendar),
    });
  } catch (error) {
    console.error('[Doctor Calendar] GET error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to load calendar' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/users/[userId]/calendar
 * Admins: any doctor. Doctors: own calendar only.
 */
export async function PUT(request, context) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const userId = params?.userId ? decodeURIComponent(params.userId) : null;
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    if (!hasAdminRole(session.user) && session.user.sub !== userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const doc = await getUserById(userId);
    if (!doc) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    if (!hasAnyRole(normalizeRoles(doc.roles), ['Doctor'])) {
      return NextResponse.json(
        { error: 'User does not have the Doctor role' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const calendar = await saveDoctorCalendar(userId, body || {});
    return NextResponse.json({ success: true, calendar });
  } catch (error) {
    console.error('[Doctor Calendar] PUT error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to save calendar' },
      { status: 400 }
    );
  }
}
