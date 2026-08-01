import { NextResponse } from 'next/server';
import {
  getCalendarConfig,
  toCalendarPublicView,
} from '../../../lib/calendar-config';

export const dynamic = 'force-dynamic';

/** Public booking URL/provider for CTAs across the site. */
export async function GET() {
  try {
    const config = await getCalendarConfig();
    return NextResponse.json({
      success: true,
      calendar: toCalendarPublicView(config),
    });
  } catch (error) {
    console.error('[Calendar Public] GET error:', error);
    return NextResponse.json(
      {
        success: true,
        calendar: {
          provider: 'calendly',
          bookingUrl: 'https://calendly.com/kadriaf-lukariagroup/30min',
          eventTypeUrl: 'https://calendly.com/kadriaf-lukariagroup/30min',
          bookingLabel: 'Book an appointment',
          enabled: true,
        },
      },
      { status: 200 }
    );
  }
}
