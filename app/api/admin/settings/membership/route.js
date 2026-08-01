import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../lib/api-auth';
import {
  getMembershipOfferings,
  saveMembershipOfferings,
} from '../../../../../lib/membership-offerings';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const offerings = await getMembershipOfferings({ activeOnly: false });
    return NextResponse.json({ success: true, offerings });
  } catch (error) {
    console.error('[Membership Offerings Admin] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load membership offerings', details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json();
    const offerings = await saveMembershipOfferings(body.offerings || body || []);
    return NextResponse.json({ success: true, offerings });
  } catch (error) {
    console.error('[Membership Offerings Admin] PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to save membership offerings', details: error.message },
      { status: 500 }
    );
  }
}
