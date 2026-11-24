import { NextResponse } from 'next/server';
import {
  DEFAULT_FEATURE_FLAGS,
  getFeatureFlags,
} from '../../../lib/feature-flags';

export const dynamic = 'force-dynamic';

/** Public feature flags for nav / shell (no secrets). */
export async function GET() {
  try {
    const flags = await getFeatureFlags();
    return NextResponse.json({ success: true, flags });
  } catch (error) {
    console.error('[features public] GET', error);
    return NextResponse.json({
      success: true,
      flags: { ...DEFAULT_FEATURE_FLAGS },
    });
  }
}
