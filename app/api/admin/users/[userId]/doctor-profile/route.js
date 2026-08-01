import { NextResponse } from 'next/server';
import { getApiSession, hasAdminRole } from '../../../../../../lib/api-auth';
import {
  getDoctorProfileForUser,
  saveDoctorProfile,
} from '../../../../../../lib/doctor-profile';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/users/[userId]/doctor-profile
 * Admins can edit any doctor's public profile.
 */
export async function GET(request, context) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const params = await context.params;
    const userId = params?.userId ? decodeURIComponent(params.userId) : null;
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }
    const profile = await getDoctorProfileForUser(userId);
    if (!profile) {
      return NextResponse.json(
        { error: 'Doctor profile not found (user must have Doctor role)' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, profile });
  } catch (error) {
    console.error('[admin doctor-profile] GET', error);
    return NextResponse.json(
      { error: error.message || 'Failed to load profile' },
      { status: 500 }
    );
  }
}

export async function PUT(request, context) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const params = await context.params;
    const userId = params?.userId ? decodeURIComponent(params.userId) : null;
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }
    const body = await request.json();
    const profile = await saveDoctorProfile(userId, body || {});
    return NextResponse.json({ success: true, profile });
  } catch (error) {
    console.error('[admin doctor-profile] PUT', error);
    return NextResponse.json(
      { error: error.message || 'Failed to save profile' },
      { status: 400 }
    );
  }
}
