import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../lib/api-auth';
import {
  getInviteEmailTemplate,
  saveInviteEmailTemplate,
  renderInviteTemplate,
} from '../../../../../lib/invite-email';
import { sendOutboundMail } from '../../../../../lib/outbound-mail';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const template = await getInviteEmailTemplate();
    return NextResponse.json({ success: true, template });
  } catch (error) {
    console.error('[Invite Email Settings] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load invite email template', details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json();
    const template = await saveInviteEmailTemplate(body || {});
    return NextResponse.json({ success: true, template });
  } catch (error) {
    console.error('[Invite Email Settings] PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to save invite email template', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const to = (body.to || session.user.email || '').trim();
    if (!to) {
      return NextResponse.json({ error: 'Recipient email is required' }, { status: 400 });
    }

    const template = body.template
      ? await saveInviteEmailTemplate(body.template).catch(() => getInviteEmailTemplate())
      : await getInviteEmailTemplate();

    // If body.template provided without save intent, just render unsaved draft
    const draft = body.draft
      ? {
          subject: body.draft.subject || template.subject,
          fromName: body.draft.fromName || template.fromName,
          htmlBody: body.draft.htmlBody || template.htmlBody,
        }
      : template;

    const rendered = renderInviteTemplate(draft, {
      inviteLink: `${process.env.AUTH0_BASE_URL || 'https://localhost:3500'}/api/auth/login`,
      email: to,
      inviterName: session.user.name || session.user.email || 'A Serenitì administrator',
    });

    await sendOutboundMail({
      to,
      subject: `[Test] ${rendered.subject}`,
      htmlBody: rendered.htmlBody,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Invite Email Settings] POST test error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send test invite email' },
      { status: 500 }
    );
  }
}
