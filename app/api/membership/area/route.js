import { NextResponse } from 'next/server';
import { featureDisabledResponse } from '../../../../lib/feature-flags';
import { getApiSession } from '../../../../lib/api-auth';
import { getMembershipAreaContent } from '../../../../lib/membership-area-content';

export const dynamic = 'force-dynamic';

/**
 * GET /api/membership/area — active tabs/sections/items for the Membership Area page
 */
export async function GET(request) {
  const disabled = await featureDisabledResponse('membership');
  if (disabled) return disabled;
  try {
    const session = await getApiSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const content = await getMembershipAreaContent({ activeOnly: true });
    return NextResponse.json({ success: true, content });
  } catch (error) {
    console.error('[Membership Area] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load membership area', details: error.message },
      { status: 500 }
    );
  }
}
