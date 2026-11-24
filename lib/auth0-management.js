import { ManagementClient } from 'auth0';

/**
 * Auth0 Management API client (M2M).
 * Grant the M2M app: create:users, create:user_tickets, read:users, update:users
 * Optional: read:connections (for connection_id password tickets)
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

/** Password tickets only work for Auth0 DB (Username-Password) identities. */
export function isDatabaseAuth0User(user) {
  if (!user) return false;
  const userId = String(user.user_id || user.userId || '');
  if (userId.startsWith('auth0|')) return true;
  const identities = Array.isArray(user.identities) ? user.identities : [];
  return identities.some(
    (id) =>
      id?.provider === 'auth0' ||
      id?.connection === getAuth0DbConnection()
  );
}

/**
 * Find all Auth0 users matching email.
 */
export async function findAuth0UsersByEmail(management, email) {
  const normalized = String(email || '')
    .trim()
    .toLowerCase();
  if (!normalized) return [];

  try {
    if (typeof management.users.listUsersByEmail === 'function') {
      const result = unwrap(
        await management.users.listUsersByEmail({ email: normalized })
      );
      return Array.isArray(result) ? result : [];
    }
  } catch (err) {
    console.warn('[Auth0] listUsersByEmail failed, falling back to search:', err.message);
  }

  const page = unwrap(
    await management.users.list({
      q: `email:"${normalized.replace(/"/g, '\\"')}"`,
      search_engine: 'v3',
      per_page: 10,
    })
  );
  const users = Array.isArray(page) ? page : page?.users || [];
  return users.filter((u) => String(u.email || '').toLowerCase() === normalized);
}

/**
 * Find Auth0 user by email (prefers DB connection; otherwise first match).
 */
export async function findAuth0UserByEmail(management, email) {
  const users = await findAuth0UsersByEmail(management, email);
  return users.find(isDatabaseAuth0User) || users[0] || null;
}

async function createDbUserForInvite(management, email) {
  const connection = getAuth0DbConnection();
  const normalizedEmail = String(email).trim().toLowerCase();
  // Auth0 DB connections require a password on create; user resets via ticket.
  const tempPassword = `Tmp!${Math.random().toString(36).slice(2)}${Date.now()}Aa1`;

  return unwrap(
    await management.users.create({
      connection,
      email: normalizedEmail,
      password: tempPassword,
      email_verified: false,
      verify_email: false,
    })
  );
}

/**
 * Ensure there is a DB-connection Auth0 user for the invite password ticket.
 * Social-only users (e.g. google-oauth2|...) cannot receive change-password tickets.
 *
 * @returns {{ user: object, created: boolean, inviteMode: 'password' | 'login' }}
 */
export async function ensureAuth0UserForInvite(management, email) {
  const existingUsers = await findAuth0UsersByEmail(management, email);
  const dbUser = existingUsers.find(isDatabaseAuth0User);
  if (dbUser) {
    return { user: dbUser, created: false, inviteMode: 'password' };
  }

  try {
    const created = await createDbUserForInvite(management, email);
    return { user: created, created: true, inviteMode: 'password' };
  } catch (err) {
    // Race: another request created the DB user
    const again = await findAuth0UsersByEmail(management, email);
    const dbAgain = again.find(isDatabaseAuth0User);
    if (dbAgain) {
      return { user: dbAgain, created: false, inviteMode: 'password' };
    }

    // Social-only account exists and tenant blocks a second identity for that email
    const social = again[0] || existingUsers[0];
    if (social) {
      console.warn(
        '[Auth0] Could not create DB user for invite; falling back to login link:',
        err.message
      );
      return { user: social, created: false, inviteMode: 'login' };
    }
    throw err;
  }
}

async function resolveDbConnectionId(management) {
  if (process.env.AUTH0_DB_CONNECTION_ID) {
    return process.env.AUTH0_DB_CONNECTION_ID;
  }

  const name = getAuth0DbConnection();
  try {
    let connections = [];
    if (typeof management.connections?.list === 'function') {
      const page = unwrap(await management.connections.list({ per_page: 100 }));
      connections = Array.isArray(page) ? page : page?.connections || [];
    } else if (typeof management.connections?.getAll === 'function') {
      const page = unwrap(await management.connections.getAll({ per_page: 100 }));
      connections = Array.isArray(page) ? page : [];
    }
    const match = connections.find((c) => c.name === name);
    return match?.id || null;
  } catch (err) {
    console.warn('[Auth0] Could not resolve DB connection id:', err.message);
    return null;
  }
}

/**
 * Delete an Auth0 user by id. Treats 404 as already gone.
 */
export async function deleteAuth0User(management, userId) {
  if (!userId) throw new Error('userId is required');
  try {
    if (typeof management.users.delete === 'function') {
      await management.users.delete(userId);
      return { deleted: true };
    }
    if (typeof management.users.deleteUser === 'function') {
      await management.users.deleteUser({ id: userId });
      return { deleted: true };
    }
    throw new Error('Auth0 Management client has no users.delete method');
  } catch (err) {
    const status = err.statusCode || err.status || err.body?.statusCode;
    if (status === 404) {
      return { deleted: false, missing: true };
    }
    throw err;
  }
}

/**
 * Create a change-password ticket (invite / set-password link).
 * Prefer DB user_id; fall back to email + connection_id when needed.
 */
export async function createPasswordChangeTicket(management, userId, resultUrl, email) {
  const resolvedResultUrl = (
    resultUrl ||
    process.env.AUTH0_BASE_URL ||
    process.env.APP_BASE_URL ||
    'https://serenity.lukariagroup.com'
  ).replace(/\/$/, '');

  const payload = {
    result_url: resolvedResultUrl,
    mark_email_as_verified: true,
    ttl_sec: 60 * 60 * 24 * 7,
  };

  // Ties the ticket to the Serenitì app so result_url is validated against its Allowed Logout URLs
  const clientId = process.env.AUTH0_CLIENT_ID;
  if (clientId) {
    payload.client_id = clientId;
  }

  if (userId && String(userId).startsWith('auth0|')) {
    try {
      return unwrap(
        await management.tickets.changePassword({
          ...payload,
          user_id: userId,
        })
      );
    } catch (err) {
      const msg = String(err.message || '');
      if (!msg.includes('operation_not_supported') && err.errorCode !== 'operation_not_supported') {
        throw err;
      }
      console.warn('[Auth0] Password ticket by user_id failed; trying connection/email');
    }
  }

  const connectionId = await resolveDbConnectionId(management);
  if (!email || !connectionId) {
    throw new Error(
      'Cannot create password invite for this user. They may only have a social login (e.g. Google). Invite a Username-Password user, or ask them to sign in with their existing provider.'
    );
  }

  return unwrap(
    await management.tickets.changePassword({
      ...payload,
      email: String(email).trim().toLowerCase(),
      connection_id: connectionId,
    })
  );
}
