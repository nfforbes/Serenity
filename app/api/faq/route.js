import { NextResponse } from 'next/server';
import { getFaqContent, DEFAULT_FAQ_CONTENT } from '../../../lib/faq-content';

export const dynamic = 'force-dynamic';

/** Public FAQ content for /faq */
export async function GET() {
  try {
    const content = await getFaqContent();
    return NextResponse.json({ success: true, content });
  } catch (error) {
    console.error('[FAQ public] GET', error);
    return NextResponse.json({
      success: true,
      content: DEFAULT_FAQ_CONTENT,
    });
  }
}
