import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole, hasAdminRole } from '../../../../lib/api-auth';
import { hasAnyRole, rolesFromAuth0User, normalizeRoles } from '../../../../lib/roles';
import {
  getDoctorProfileForUser,
  saveDoctorProfile,
} from '../../../../lib/doctor-profile';
import { upsertUserOnLogin } from '../../../../lib/users';

export const dynamic = 'force-dynamic';

function sessionRoles(user) {
  return normalizeRoles(user?.roles || user?.groups || rolesFromAuth0User(user));
}

/**
 * GET /api/doctor/profile — current doctor's public profile (editable view)
 */
export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!hasAnyRole(sessionRoles(session.user), ['Doctor'])) {
      return NextResponse.json(
        { error: 'Only users with the Doctor role have a public profile' },
        { status: 403 }
      );
    }

    await upsertUserOnLogin(session.user);
    const profile = await getDoctorProfileForUser(session.user.sub);
    if (!profile) {
      return NextResponse.json({ error: 'Doctor profile not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, profile });
  } catch (error) {
    console.error('[doctor/profile] GET', error);
    return NextResponse.json(
      { error: error.message || 'Failed to load profile' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/doctor/profile — save own profile
 */
export async function PUT(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!hasAnyRole(sessionRoles(session.user), ['Doctor']) && !hasAdminRole(session.user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (!hasAnyRole(sessionRoles(session.user), ['Doctor'])) {
      return NextResponse.json(
        { error: 'Only users with the Doctor role can edit this profile' },
        { status: 403 }
      );
    }

    await upsertUserOnLogin(session.user);
    const body = await request.json();
    const profile = await saveDoctorProfile(session.user.sub, body || {});
    return NextResponse.json({ success: true, profile });
  } catch (error) {
    console.error('[doctor/profile] PUT', error);
    return NextResponse.json(
      { error: error.message || 'Failed to save profile' },
      { status: 400 }
    );
  }
}
