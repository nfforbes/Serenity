import { NextResponse } from 'next/server';
import {
  getTestimonialsContent,
  selectPublicTestimonials,
} from '../../../lib/testimonials-content';

export const dynamic = 'force-dynamic';

/** Public testimonials page payload (empty when disabled). */
export async function GET() {
  try {
    const content = await getTestimonialsContent();
    const selected = selectPublicTestimonials(content);
    return NextResponse.json({
      success: true,
      enabled: selected.enabled,
      items: selected.items,
    });
  } catch (error) {
    console.error('[testimonials public] GET', error);
    return NextResponse.json({
      success: true,
      enabled: false,
      items: [],
    });
  }
}
