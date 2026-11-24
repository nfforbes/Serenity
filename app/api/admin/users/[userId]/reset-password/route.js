import { NextResponse } from 'next/server';
import { getApiSession, hasAdminRole } from '../../../../../../lib/api-auth';
import {
  createPasswordChangeTicket,
  findAuth0UsersByEmail,
  getManagementClient,
  isDatabaseAuth0User,
} from '../../../../../../lib/auth0-management';
import { defaultInviteResultUrl } from '../../../../../../lib/invite-email';
import { sendOutboundMail } from '../../../../../../lib/outbound-mail';
import { getUserById } from '../../../../../../lib/users';
import { appBaseUrl } from '../../../../../../lib/settings';

export const dynamic = 'force-dynamic';

function buildResetEmail({ resetLink, email, adminName }) {
  const site = appBaseUrl().replace(/\/$/, '') || 'https://serenity.lukariagroup.com';
  return {
    subject: 'Reset your Serenitì password',
    htmlBody: `<p>Hello,</p>
<p>${adminName} requested a password reset for your <strong>Serenitì by LuKaria</strong> account (${email}).</p>
<p><a href="${resetLink}">Set a new password</a></p>
<p>If the button does not work, copy and paste this URL into your browser:<br/>${resetLink}</p>
<p>After you set your password, you will return to <a href="${site}">${site.replace(/^https?:\/\//, '')}</a>.</p>
<p>If you did not expect this email, you can ignore it.</p>`,
  };
}

export async function POST(request, context) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const userId = params?.userId ? decodeURIComponent(params.userId) : null;
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const mongoUser = await getUserById(userId);
    if (!mongoUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const email = String(mongoUser.email || '')
      .trim()
      .toLowerCase();
    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { error: 'User has no email address for password reset' },
        { status: 400 }
      );
    }

    let management;
    try {
      management = getManagementClient();
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err.message ||
            'Auth0 Management API is not configured. Set MANAGEMENT_AUTH0_CLIENT_ID / SECRET.',
        },
        { status: 500 }
      );
    }

    let auth0UserId = userId;
    if (!String(userId).startsWith('auth0|')) {
      const matches = await findAuth0UsersByEmail(management, email);
      const dbUser = matches.find(isDatabaseAuth0User);
      if (!dbUser) {
        return NextResponse.json(
          {
            error:
              'This user signs in with a social provider (e.g. Google) and has no password to reset. Ask them to use their existing sign-in method.',
          },
          { status: 400 }
        );
      }
      auth0UserId = dbUser.user_id || dbUser.userId;
    }

    const ticket = await createPasswordChangeTicket(
      management,
      auth0UserId,
      defaultInviteResultUrl(),
      email
    );
    const resetLink = ticket?.ticket || ticket?.url;
    if (!resetLink) {
      return NextResponse.json(
        { error: 'Failed to create Auth0 password reset ticket' },
        { status: 500 }
      );
    }

    const adminName =
      session.user.name || session.user.email || 'A Serenitì administrator';
    const mail = buildResetEmail({ resetLink, email, adminName });
    await sendOutboundMail({
      to: email,
      subject: mail.subject,
      htmlBody: mail.htmlBody,
    });

    return NextResponse.json({
      success: true,
      message: `Password reset email sent to ${email}`,
    });
  } catch (error) {
    console.error('[Admin Reset Password] Error:', error);
    const status = error.statusCode || error.status || 500;
    const message =
      error.message || error.body?.message || 'Failed to reset password';
    return NextResponse.json(
      { error: message },
      { status: status >= 400 ? status : 500 }
    );
  }
}
