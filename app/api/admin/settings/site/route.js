import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../lib/api-auth';
import {
  getSiteBranding,
  saveSiteBranding,
  toSiteBrandingPublicView,
} from '../../../../../lib/site-branding';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const config = await getSiteBranding();
    return NextResponse.json({
      success: true,
      config: toSiteBrandingPublicView(config),
    });
  } catch (error) {
    console.error('[Site Branding] GET', error);
    return NextResponse.json(
      { error: 'Failed to load site settings', details: error.message },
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
    const config = await saveSiteBranding(body || {});
    return NextResponse.json({
      success: true,
      config: toSiteBrandingPublicView(config),
    });
  } catch (error) {
    console.error('[Site Branding] PUT', error);
    return NextResponse.json(
      { error: error.message || 'Failed to save site settings' },
      { status: 400 }
    );
  }
}
