import {
  getMicrosoftTokens,
  sendMicrosoftMail,
} from './microsoft-mail';
import { getGoogleTokens, sendGmail } from './google-mail';

/**
 * Send via connected Microsoft mailbox, else Google.
 * @param {{ to: string, subject: string, htmlBody: string, attachments?: any[] }} opts
 */
export async function sendOutboundMail({ to, subject, htmlBody, attachments }) {
  const msTokens = await getMicrosoftTokens();
  if (msTokens) {
    try {
      return await sendMicrosoftMail({ to, subject, htmlBody, attachments });
    } catch (err) {
      console.warn(
        '[OutboundMail] Microsoft send failed; trying Google fallback:',
        err.message
      );
      const googleTokens = await getGoogleTokens();
      if (googleTokens) {
        return sendGmail({ to, subject, htmlBody, attachments });
      }
      throw new Error(
        'Microsoft mailbox token expired or invalid. Reconnect Microsoft under Admin → Settings → Email (or connect Google as a fallback).'
      );
    }
  }

  const googleTokens = await getGoogleTokens();
  if (googleTokens) {
    return sendGmail({ to, subject, htmlBody, attachments });
  }

  throw new Error(
    'No outbound mailbox connected. Configure Email under System Settings and authorize Microsoft or Google.'
  );
}

export async function getOutboundMailStatus() {
  const [msTokens, googleTokens] = await Promise.all([
    getMicrosoftTokens(),
    getGoogleTokens(),
  ]);
  return {
    available: Boolean(msTokens || googleTokens),
    provider: msTokens ? 'microsoft' : googleTokens ? 'google' : null,
  };
}
