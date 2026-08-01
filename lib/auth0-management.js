import { ManagementClient } from 'auth0';

/**
 * Auth0 Management API client (M2M).
 * Grant the M2M app: create:users, create:user_tickets, read:users, update:users
 */
export function getManagementClient() {
  const domain = process.env.AUTH0_MANAGEMENT_ISSUER_BASE_URL;
  const clientId = process.env.MANAGEMENT_AUTH0_CLIENT_ID;
  const clientSecret = process.env.MANAGEMENT_AUTH0_CLIENT_SECRET;

  if (!domain) throw new Error('AUTH0_MANAGEMENT_ISSUER_BASE_URL is not set');
  if (!clientId) throw new Error('MANAGEMENT_AUTH0_CLIENT_ID is not set');
  if (!clientSecret) throw new Error('MANAGEMENT_AUTH0_CLIENT_SECRET is not set');

  const cleanDomain = domain.replace(/^https?:\/\//, '');

  return new ManagementClient({
    domain: cleanDomain,
    clientId,
    clientSecret,
  });
}

export function getAuth0DbConnection() {
  return process.env.AUTH0_DB_CONNECTION || 'Username-Password-Authentication';
}

function unwrap(result) {
  if (result == null) return result;
  if (result.data !== undefined) return result.data;
  return result;
}

/**
 * Find Auth0 user by email (first match).
 */
export async function findAuth0UserByEmail(management, email) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return null;

  try {
    if (typeof management.users.listUsersByEmail === 'function') {
      const result = unwrap(await management.users.listUsersByEmail({ email: normalized }));
      const users = Array.isArray(result) ? result : [];
      return users[0] || null;
    }
  } catch (err) {
    console.warn('[Auth0] listUsersByEmail failed, falling back to search:', err.message);
  }

  const page = unwrap(
    await management.users.list({
      q: `email:"${normalized.replace(/"/g, '\\"')}"`,
      search_engine: 'v3',
      per_page: 5,
    })
  );
  const users = Array.isArray(page) ? page : page?.users || [];
  return users.find((u) => String(u.email || '').toLowerCase() === normalized) || users[0] || null;
}

/**
 * Create a DB user without a known password (invite flow), or return existing.
 * @returns {{ user: object, created: boolean }}
 */
export async function ensureAuth0UserForInvite(management, email) {
  const existing = await findAuth0UserByEmail(management, email);
  if (existing) {
    return { user: existing, created: false };
  }

  const connection = getAuth0DbConnection();
  const normalizedEmail = String(email).trim().toLowerCase();
  // Auth0 DB connections typically require a password on create; user will reset via ticket.
  const tempPassword = `Tmp!${Math.random().toString(36).slice(2)}${Date.now()}Aa1`;

  try {
    const created = unwrap(
      await management.users.create({
        connection,
        email: normalizedEmail,
        password: tempPassword,
        email_verified: false,
        verify_email: false,
      })
    );
    return { user: created, created: true };
  } catch (err) {
    // Race: user created between lookup and create
    const again = await findAuth0UserByEmail(management, email);
    if (again) return { user: again, created: false };
    throw err;
  }
}

/**
 * Create a change-password ticket (invite / set-password link).
 */
export async function createPasswordChangeTicket(management, userId, resultUrl) {
  const ticket = unwrap(
    await management.tickets.changePassword({
      user_id: userId,
      result_url: resultUrl,
      mark_email_as_verified: true,
    })
  );
  return ticket;
}
