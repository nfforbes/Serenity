import { NextResponse } from 'next/server';
import { getMembershipOfferings } from '../../../../lib/membership-offerings';

export const dynamic = 'force-dynamic';

/** Public: active membership offerings for Serenity Sustain. */
export async function GET() {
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
