/** Canonical app roles — users may hold multiple. */
export const APP_ROLES = ['Patient', 'Admin', 'Doctor'];

/**
 * Normalize a roles value to a unique array of known role strings.
 * @param {unknown} roles
 * @returns {string[]}
 */
export function normalizeRoles(roles) {
  if (!roles) return [];
  const list = Array.isArray(roles) ? roles : [roles];
  const cleaned = list
    .map((r) => (typeof r === 'string' ? r.trim() : ''))
    .filter(Boolean);

  const matched = [];
  for (const role of APP_ROLES) {
    const hit = cleaned.some(
      (r) =>
        r === role ||
        r.toLowerCase() === role.toLowerCase() ||
        r.toLowerCase().includes(role.toLowerCase())
    );
    if (hit) matched.push(role);
  }
  return matched;
}

/**
 * Roles from an Auth0 session user (claims / groups).
 * @param {object | null | undefined} user
 * @returns {string[]}
 */
export function rolesFromAuth0User(user) {
  if (!user) return [];
  return normalizeRoles(
    user.groups || user['https://lukariagroup.com/roles'] || user.roles || []
  );
}

/**
 * Whether the user has any of the required roles (supports multi-role users).
 * @param {string[]} userRoles
 * @param {string[]} requiredRoles
 */
export function hasAnyRole(userRoles, requiredRoles) {
  const normalized = normalizeRoles(userRoles);
  if (!normalized.length || !requiredRoles?.length) return false;
  return requiredRoles.some((required) =>
    normalized.some(
      (r) =>
        r === required ||
        r.toLowerCase() === required.toLowerCase() ||
        r.toLowerCase().includes(required.toLowerCase())
    )
  );
}
