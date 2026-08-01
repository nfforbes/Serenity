import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../lib/api-auth';
import { getFaqContent, saveFaqContent } from '../../../../../lib/faq-content';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const content = await getFaqContent();
    return NextResponse.json({ success: true, content });
  } catch (error) {
    console.error('[FAQ settings] GET', error);
    return NextResponse.json(
      { error: 'Failed to load FAQ content', details: error.message },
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
    const content = await saveFaqContent(body || {});
    return NextResponse.json({ success: true, content });
  } catch (error) {
    console.error('[FAQ settings] PUT', error);
    return NextResponse.json(
      { error: error.message || 'Failed to save FAQ content' },
      { status: 400 }
    );
  }
}
