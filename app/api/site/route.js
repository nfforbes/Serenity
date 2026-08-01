import { NextResponse } from 'next/server';
import {
  getSiteBranding,
  toSiteBrandingPublicView,
  DEFAULT_SITE_BRANDING,
} from '../../../lib/site-branding';

export const dynamic = 'force-dynamic';

/** Public site contact / branding for footer, WhatsApp widget, contact page, hero. */
export async function GET() {
  try {
    const config = await getSiteBranding();
    return NextResponse.json({
      success: true,
      site: toSiteBrandingPublicView(config),
    });
  } catch (error) {
    console.error('[Site Branding Public] GET', error);
    return NextResponse.json({
      success: true,
      site: toSiteBrandingPublicView(DEFAULT_SITE_BRANDING),
    });
  }
}
