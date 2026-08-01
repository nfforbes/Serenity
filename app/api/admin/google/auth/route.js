import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../lib/api-auth';
import { getOauth2Client } from '../../../../../lib/google-mail';
import { GOOGLE_OAUTH_SCOPES } from '../../../../../lib/google-drive';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 401 });
    }

    const client = await getOauth2Client();
    if (!client) {
      return NextResponse.json(
        {
          error:
            'Google integration is not configured. Save Client ID and Secret in Settings first.',
        },
        { status: 400 }
      );
    }

    const authUrl = client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: GOOGLE_OAUTH_SCOPES,
    });
    return NextResponse.redirect(authUrl);
  } catch (error) {
    console.error('[Google Auth] Error:', error);
    return NextResponse.json({ error: 'Failed to generate authorization URL' }, { status: 500 });
  }
}
