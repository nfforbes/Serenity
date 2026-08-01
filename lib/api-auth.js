import { getSession } from '@auth0/nextjs-auth0';
import { hasAnyRole, rolesFromAuth0User, normalizeRoles } from './roles';

/**
 * Resolve Auth0 session for API routes (cookie session).
 * @param {Request} [request]
 */
export async function getApiSession(request) {
  try {
    const session = request ? await getSession(request) : await getSession();
    return session?.user ? session : null;
  } catch (error) {
    console.error('Cookie session lookup failed:', error.message);
    return null;
  }
}

function sessionRoles(user) {
  return normalizeRoles(user?.roles || user?.groups || rolesFromAuth0User(user));
}

/** True if session user has Admin or Doctor role. */
export function hasAdminOrDoctorRole(user) {
  return hasAnyRole(sessionRoles(user), ['Admin', 'Doctor']);
}

/** True if session user has the Admin role. */
export function hasAdminRole(user) {
  return hasAnyRole(sessionRoles(user), ['Admin']);
}
