import { NextResponse } from 'next/server';
import { featureDisabledResponse } from '../../../../lib/feature-flags';
import { getMembershipOfferings } from '../../../../lib/membership-offerings';

export const dynamic = 'force-dynamic';

/** Public: active membership offerings for Serenitì Sustain. */
export async function GET() {
  const disabled = await featureDisabledResponse('membership');
  if (disabled) return disabled;
  try {
    const offerings = await getMembershipOfferings({ activeOnly: true });
    return NextResponse.json({ success: true, offerings });
  } catch (error) {
    console.error('[Membership Offerings] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load offerings', details: error.message },
      { status: 500 }
    );
  }
}
