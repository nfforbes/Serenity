import { getSetting, setSetting, appBaseUrl } from './settings';

export const INVITE_EMAIL_SETTING_KEY = 'invite_email_template';

export const DEFAULT_INVITE_EMAIL_TEMPLATE = {
  subject: "You're invited to Serenitì by LuKaria",
  fromName: 'Serenitì by LuKaria',
  htmlBody: `<p>Hello,</p>
<p>{{inviterName}} has invited you to join <strong>Serenitì by LuKaria</strong>.</p>
<p>Click the link below to set your password and get started:</p>
<p><a href="{{inviteLink}}">Accept invitation</a></p>
<p>If the button does not work, copy and paste this URL into your browser:<br/>{{inviteLink}}</p>
<p>This invitation was sent to {{email}}.</p>`,
};

export function parseInviteTemplate(raw) {
  if (!raw) return { ...DEFAULT_INVITE_EMAIL_TEMPLATE };
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return {
      subject: parsed.subject || DEFAULT_INVITE_EMAIL_TEMPLATE.subject,
      fromName: parsed.fromName || DEFAULT_INVITE_EMAIL_TEMPLATE.fromName,
      htmlBody: parsed.htmlBody || DEFAULT_INVITE_EMAIL_TEMPLATE.htmlBody,
    };
  } catch {
    return { ...DEFAULT_INVITE_EMAIL_TEMPLATE };
  }
}

export async function getInviteEmailTemplate() {
  const doc = await getSetting(INVITE_EMAIL_SETTING_KEY);
  if (!doc?.value) {
    await setSetting(INVITE_EMAIL_SETTING_KEY, JSON.stringify(DEFAULT_INVITE_EMAIL_TEMPLATE));
    return { ...DEFAULT_INVITE_EMAIL_TEMPLATE };
  }
  return parseInviteTemplate(doc.value);
}

export async function saveInviteEmailTemplate(template) {
  const next = {
    subject: (template.subject || '').trim() || DEFAULT_INVITE_EMAIL_TEMPLATE.subject,
    fromName: (template.fromName || '').trim() || DEFAULT_INVITE_EMAIL_TEMPLATE.fromName,
    htmlBody: (template.htmlBody || '').trim() || DEFAULT_INVITE_EMAIL_TEMPLATE.htmlBody,
  };
  await setSetting(INVITE_EMAIL_SETTING_KEY, JSON.stringify(next));
  return next;
}

export function renderInviteTemplate(template, { inviteLink, email, inviterName }) {
  const replace = (text) =>
    String(text || '')
      .replaceAll('{{inviteLink}}', inviteLink || '')
      .replaceAll('{{email}}', email || '')
      .replaceAll('{{inviterName}}', inviterName || 'A Serenitì administrator');

  return {
    subject: replace(template.subject),
    htmlBody: replace(template.htmlBody),
    fromName: template.fromName,
  };
}

/** Where Auth0 sends the user after they set/reset their password (must be an Allowed Logout URL). */
export function defaultInviteResultUrl() {
  return appBaseUrl().replace(/\/$/, '') || 'https://serenity.lukariagroup.com';
}
