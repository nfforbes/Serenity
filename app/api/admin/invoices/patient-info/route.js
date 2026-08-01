import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../lib/api-auth';
import {
  buildPatientInvoiceSnapshot,
} from '../../../../../lib/invoices';
import { getUserById, toAdminUserView } from '../../../../../lib/users';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/invoices/patient-info?userId=
 * Returns user + billable profile snapshot for invoice form.
 */
export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = new URL(request.url).searchParams.get('userId');
    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const user = await getUserById(userId);
    if (!user) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    const patient = await buildPatientInvoiceSnapshot(userId);

    return NextResponse.json({
      success: true,
      user: toAdminUserView(user),
      patient,
    });
  } catch (error) {
    console.error('[invoice patient-info]', error);
    return NextResponse.json(
      { error: 'Failed to load patient info', details: error.message },
      { status: 500 }
    );
  }
}
