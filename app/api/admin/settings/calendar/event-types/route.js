import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../../lib/api-auth';
import { getCalendarConfig } from '../../../../../../lib/calendar-config';
import { listCalendlyEventTypes } from '../../../../../../lib/calendly';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/settings/calendar/event-types
 * Lists Calendly event types for the org API token (for importing into appointment types).
 */
export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const config = await getCalendarConfig();
    if (!config.apiToken) {
      return NextResponse.json(
        {
          error:
            'Save a Calendly personal access token first, then import event types.',
        },
        { status: 503 }
      );
    }

    const eventTypes = await listCalendlyEventTypes(config.apiToken);
    return NextResponse.json({
      success: true,
      eventTypes,
      activeCount: eventTypes.filter((t) => t.active).length,
    });
  } catch (error) {
    console.error('[Calendar event-types] GET error:', error);
    return NextResponse.json(
      {
        error: error.message || 'Failed to list Calendly event types',
        details: error.data || undefined,
        requiredScopes: error.requiredScopes || undefined,
      },
      { status: error.status && error.status < 500 ? error.status : 500 }
    );
  }
}
