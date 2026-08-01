import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../lib/api-auth';
import {
  createPasswordChangeTicket,
  ensureAuth0UserForInvite,
  getManagementClient,
} from '../../../../../lib/auth0-management';
import {
  defaultInviteResultUrl,
  getInviteEmailTemplate,
  renderInviteTemplate,
} from '../../../../../lib/invite-email';
import { sendOutboundMail } from '../../../../../lib/outbound-mail';
import { normalizeRoles } from '../../../../../lib/roles';
import { toAdminUserView, upsertInvitedUser } from '../../../../../lib/users';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'A valid email is required' }, { status: 400 });
    }

    const roles = normalizeRoles(body.roles?.length ? body.roles : ['Patient']);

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

    const { user: auth0User, created } = await ensureAuth0UserForInvite(management, email);
    const userId = auth0User?.user_id || auth0User?.userId;
    if (!userId) {
      return NextResponse.json(
        { error: 'Auth0 did not return a user id for the invitee' },
        { status: 500 }
      );
    }

    const ticket = await createPasswordChangeTicket(
      management,
      userId,
      defaultInviteResultUrl()
    );
    const inviteLink = ticket?.ticket || ticket?.url;
    if (!inviteLink) {
      return NextResponse.json(
        { error: 'Failed to create Auth0 invite / password ticket' },
        { status: 500 }
      );
    }

    const mongoUser = await upsertInvitedUser({
      userId,
      email,
      name: auth0User.name || email,
      roles,
    });

    const template = await getInviteEmailTemplate();
    const rendered = renderInviteTemplate(template, {
      inviteLink,
      email,
      inviterName: session.user.name || session.user.email || 'A Serenity administrator',
    });

    await sendOutboundMail({
      to: email,
      subject: rendered.subject,
      htmlBody: rendered.htmlBody,
    });

    return NextResponse.json({
      success: true,
      created,
      user: toAdminUserView(mongoUser),
      message: created
        ? `Invitation sent to ${email}`
        : `User already existed in Auth0; invite / set-password email sent to ${email}`,
    });
  } catch (error) {
    console.error('[Admin Invite User] Error:', error);
    const status = error.statusCode || error.status || 500;
    const message =
      error.message ||
      error.body?.message ||
      'Failed to invite user';
    return NextResponse.json({ error: message }, { status: status >= 400 ? status : 500 });
  }
}
