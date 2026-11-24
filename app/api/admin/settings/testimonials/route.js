import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../lib/api-auth';
import {
  getTestimonialsContent,
  saveTestimonialsContent,
  toAdminTestimonialsView,
} from '../../../../../lib/testimonials-content';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const content = await getTestimonialsContent();
    return NextResponse.json({
      success: true,
      content: toAdminTestimonialsView(content),
    });
  } catch (error) {
    console.error('[testimonials settings] GET', error);
    return NextResponse.json(
      { error: 'Failed to load testimonials', details: error.message },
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
    const content = await saveTestimonialsContent(body || {});
    return NextResponse.json({
      success: true,
      content: toAdminTestimonialsView(content),
    });
  } catch (error) {
    console.error('[testimonials settings] PUT', error);
    return NextResponse.json(
      { error: error.message || 'Failed to save testimonials' },
      { status: 400 }
    );
  }
}
