import { NextResponse } from 'next/server';
import {
  getContactPageContent,
  toPublicContactLocations,
  toPublicContactReview,
  DEFAULT_CONTACT_PAGE_CONTENT,
} from '../../../lib/contact-page-content';

export const dynamic = 'force-dynamic';

/** Public Contact Us page: locations (maps) + review link */
export async function GET() {
  try {
    const content = await getContactPageContent();
    return NextResponse.json({
      success: true,
      locations: toPublicContactLocations(content),
      review: toPublicContactReview(content),
    });
  } catch (error) {
    console.error('[Contact page public] GET', error);
    return NextResponse.json({
      success: true,
      locations: toPublicContactLocations(DEFAULT_CONTACT_PAGE_CONTENT),
      review: toPublicContactReview(DEFAULT_CONTACT_PAGE_CONTENT),
    });
  }
}
