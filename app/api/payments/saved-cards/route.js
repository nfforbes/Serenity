import { NextResponse } from 'next/server';
import { featureDisabledResponse } from '../../../../lib/feature-flags';
import { getApiSession } from '../../../../lib/api-auth';
import {
  listSavedCardsForPatient,
  deleteSavedCard,
} from '../../../../lib/payments';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const disabled = await featureDisabledResponse('checkout');
  if (disabled) return disabled;
  try {
    const session = await getApiSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const cards = await listSavedCardsForPatient(session.user.sub);
    return NextResponse.json({ success: true, cards });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to load saved cards', details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  const disabled = await featureDisabledResponse('checkout');
  if (disabled) return disabled;
  try {
    const session = await getApiSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json().catch(() => ({}));
    const id = body.id || body.hosteddataid;
    if (!id) {
      return NextResponse.json({ error: 'id required' }, { status: 400 });
    }
    await deleteSavedCard(session.user.sub, id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to remove card', details: error.message },
      { status: 500 }
    );
  }
}
