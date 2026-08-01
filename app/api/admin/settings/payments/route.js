import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../lib/api-auth';
import {
  getFiservConfig,
  saveFiservConfig,
  toFiservAdminView,
} from '../../../../../lib/fiserv-connect';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const config = await getFiservConfig();
    return NextResponse.json({
      success: true,
      config: toFiservAdminView(config),
    });
  } catch (error) {
    console.error('[payments settings] GET', error);
    return NextResponse.json(
      { error: 'Failed to load payment settings', details: error.message },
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
    const config = await saveFiservConfig(body || {});
    return NextResponse.json({
      success: true,
      config: toFiservAdminView(config),
    });
  } catch (error) {
    console.error('[payments settings] PUT', error);
    return NextResponse.json(
      { error: error.message || 'Failed to save payment settings' },
      { status: 400 }
    );
  }
}
