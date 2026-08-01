import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../lib/api-auth';
import {
  getMembershipAreaContent,
  saveMembershipAreaContent,
} from '../../../../../lib/membership-area-content';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const content = await getMembershipAreaContent({ activeOnly: false });
    return NextResponse.json({ success: true, content });
  } catch (error) {
    console.error('[Membership Area Admin] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load membership area content', details: error.message },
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
    const content = await saveMembershipAreaContent(body.content || body);
    return NextResponse.json({ success: true, content });
  } catch (error) {
    console.error('[Membership Area Admin] PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to save membership area content', details: error.message },
      { status: 500 }
    );
  }
}
