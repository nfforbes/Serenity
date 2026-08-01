import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../lib/api-auth';
import {
  getContactPageContent,
  saveContactPageContent,
} from '../../../../../lib/contact-page-content';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const content = await getContactPageContent();
    return NextResponse.json({ success: true, content });
  } catch (error) {
    console.error('[Contact page settings] GET', error);
    return NextResponse.json(
      { error: 'Failed to load contact page settings', details: error.message },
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
    const content = await saveContactPageContent(body || {});
    return NextResponse.json({ success: true, content });
  } catch (error) {
    console.error('[Contact page settings] PUT', error);
    return NextResponse.json(
      { error: error.message || 'Failed to save contact page settings' },
      { status: 400 }
    );
  }
}
