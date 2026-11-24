import { NextResponse } from 'next/server';
import { featureDisabledResponse } from '../../../../lib/feature-flags';
import { ObjectId } from 'mongodb';
import { getApiSession } from '../../../../lib/api-auth';
import {
  getLabResultById,
  deleteLabResultMeta,
  toLabResultView,
} from '../../../../lib/lab-results-storage';

export const dynamic = 'force-dynamic';

/**
 * DELETE /api/lab-results/[id] — remove metadata for own upload
 * (remote file left in SharePoint/Drive for clinic retention)
 */
export async function DELETE(request, { params }) {
  const disabled = await featureDisabledResponse('labResults');
  if (disabled) return disabled;
  try {
    const session = await getApiSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    }

    const doc = await getLabResultById(id);
    if (!doc) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    if (doc.patientId !== session.user.sub) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await deleteLabResultMeta(id);
    return NextResponse.json({
      success: true,
      removed: toLabResultView(doc),
    });
  } catch (error) {
    console.error('[lab-results] DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to remove lab result', details: error.message },
      { status: 500 }
    );
  }
}
