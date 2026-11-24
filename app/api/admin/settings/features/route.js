import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../lib/api-auth';
import {
  FEATURE_FLAG_DEFS,
  getFeatureFlags,
  saveFeatureFlags,
} from '../../../../../lib/feature-flags';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const flags = await getFeatureFlags();
    return NextResponse.json({
      success: true,
      flags,
      defs: FEATURE_FLAG_DEFS,
    });
  } catch (error) {
    console.error('[feature flags settings] GET', error);
    return NextResponse.json(
      { error: 'Failed to load feature flags', details: error.message },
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
    const flags = await saveFeatureFlags(body?.flags || body || {});
    return NextResponse.json({
      success: true,
      flags,
      defs: FEATURE_FLAG_DEFS,
    });
  } catch (error) {
    console.error('[feature flags settings] PUT', error);
    return NextResponse.json(
      { error: error.message || 'Failed to save feature flags' },
      { status: 400 }
    );
  }
}
