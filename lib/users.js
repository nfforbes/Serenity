import { getDatabase } from './mongodb';
import { APP_ROLES, normalizeRoles, rolesFromAuth0User, hasAnyRole } from './roles';

export const USERS_COLLECTION = 'users';

/**
 * @returns {Promise<import('mongodb').Collection>}
 */
export async function getUsersCollection() {
  const db = await getDatabase();
  const collection = db.collection(USERS_COLLECTION);
  // Best-effort unique index (ignore if already exists)
  collection.createIndex({ userId: 1 }, { unique: true }).catch(() => {});
  return collection;
}

/**
 * Map a Mongo user document to the shape the admin UI historically expected from Auth0.
 * @param {object} doc
 */
export function toAdminUserView(doc) {
  if (!doc) return null;
  const roles = normalizeRoles(doc.roles);
  const view = {
    user_id: doc.userId,
    email: doc.email || '',
    name: doc.name || '',
    nickname: doc.nickname || '',
    picture: doc.picture || null,
    email_verified: Boolean(doc.emailVerified),
    blocked: Boolean(doc.blocked),
    roles,
    groups: roles,
    created_at: doc.createdAt
      ? new Date(doc.createdAt).toISOString()
      : null,
    updated_at: doc.updatedAt
      ? new Date(doc.updatedAt).toISOString()
      : null,
    last_login: doc.lastLoginAt
      ? new Date(doc.lastLoginAt).toISOString()
      : null,
    logins_count: doc.loginsCount || 0,
  };
  if (hasAnyRole(roles, ['Doctor'])) {
    // Lazy import avoided — inline mask via calendar helper would cycle; expose flags only here
    const cal = doc.calendar || {};
    view.calendar = {
      enabled: cal.enabled !== false,
      displayName: cal.displayName || '',
      bookingUrl: cal.bookingUrl || '',
      eventTypeUrl: cal.eventTypeUrl || '',
      eventTypeUri: cal.eventTypeUri || '',
      bookingLabel: cal.bookingLabel || '',
      hasApiToken: Boolean(cal.apiToken),
    };
  }
  return view;
}

/**
 * Upsert the Auth0 user into Mongo `users` on login.
 * Mongo roles are source of truth once set; Auth0 roles seed first login only.
 * @param {object} auth0User - session.user
 * @returns {Promise<object>} Mongo user document
 */
export async function upsertUserOnLogin(auth0User) {
  if (!auth0User?.sub) {
    throw new Error('Cannot sync user without Auth0 sub');
  }

  const collection = await getUsersCollection();
  const now = new Date();
  const existing = await collection.findOne({ userId: auth0User.sub });

  const auth0Roles = rolesFromAuth0User(auth0User);
  let roles;
  if (existing?.roles?.length) {
    roles = normalizeRoles(existing.roles);
  } else if (auth0Roles.length) {
    roles = auth0Roles;
  } else {
    roles = ['Patient'];
  }

  const baseFields = {
    email: auth0User.email || existing?.email || '',
    name: auth0User.name || existing?.name || '',
    nickname: auth0User.nickname || existing?.nickname || '',
    picture: auth0User.picture || existing?.picture || null,
    emailVerified: Boolean(
      auth0User.email_verified ?? existing?.emailVerified ?? false
    ),
    roles,
    lastLoginAt: now,
    updatedAt: now,
  };

  if (existing) {
    await collection.updateOne(
      { userId: auth0User.sub },
      {
        $set: baseFields,
        $inc: { loginsCount: 1 },
      }
    );
  } else {
    await collection.insertOne({
      userId: auth0User.sub,
      ...baseFields,
      blocked: false,
      createdAt: now,
      loginsCount: 1,
    });
  }

  return collection.findOne({ userId: auth0User.sub });
}

/**
 * @param {string} userId - Auth0 sub
 */
export async function getUserById(userId) {
  if (!userId) return null;
  const collection = await getUsersCollection();
  return collection.findOne({ userId });
}

/**
 * Case-insensitive email lookup.
 * @param {string} email
 */
export async function getUserByEmail(email) {
  if (!email) return null;
  const collection = await getUsersCollection();
  const normalized = String(email).trim().toLowerCase();
  return collection.findOne({
    email: { $regex: `^${normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
  });
}

/**
 * @param {string} userId
 * @returns {Promise<string[]>}
 */
export async function getUserRoles(userId) {
  const doc = await getUserById(userId);
  return normalizeRoles(doc?.roles);
}

/**
 * Replace roles for a user (multi-role supported).
 * @param {string} userId
 * @param {string[]} roles
 */
export async function setUserRoles(userId, roles) {
  const normalized = normalizeRoles(roles);
  const collection = await getUsersCollection();
  await collection.updateOne(
    { userId },
    {
      $set: {
        roles: normalized.length ? normalized : ['Patient'],
        updatedAt: new Date(),
      },
    }
  );
  return collection.findOne({ userId });
}

/**
 * List users for User Management with search / status / pagination.
 */
export async function listUsers({
  search = '',
  status = 'all',
  page = 0,
  perPage = 20,
  sort = 'createdAt',
  direction = -1,
} = {}) {
  const collection = await getUsersCollection();
  const filter = {};

  const q = (search || '').trim();
  if (q.length >= 2) {
    const regex = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    filter.$or = [
      { email: regex },
      { name: regex },
      { nickname: regex },
      { userId: regex },
    ];
  }

  if (status === 'verified') filter.emailVerified = true;
  else if (status === 'pending') filter.emailVerified = { $ne: true };
  else if (status === 'blocked') filter.blocked = true;

  const sortFieldMap = {
    created_at: 'createdAt',
    createdAt: 'createdAt',
    last_login: 'lastLoginAt',
    lastLoginAt: 'lastLoginAt',
    email: 'email',
    name: 'name',
  };
  const sortField = sortFieldMap[sort] || 'createdAt';
  const sortDir = Number(direction) === 1 || direction === '1' ? 1 : -1;

  const total = await collection.countDocuments(filter);
  const skip = Math.max(0, page) * Math.max(1, perPage);
  const docs = await collection
    .find(filter)
    .sort({ [sortField]: sortDir })
    .skip(skip)
    .limit(Math.max(1, perPage))
    .toArray();

  return {
    users: docs.map(toAdminUserView),
    total,
    start: skip,
    limit: perPage,
    length: docs.length,
  };
}

/**
 * Remove a user document from Mongo `users`.
 * @param {string} userId - Auth0 sub
 * @returns {Promise<{ deletedCount: number }>}
 */
export async function deleteUserById(userId) {
  if (!userId) throw new Error('userId is required');
  const collection = await getUsersCollection();
  const result = await collection.deleteOne({ userId });
  return { deletedCount: result.deletedCount || 0 };
}

/**
 * Create or update a Mongo user record for an invited Auth0 user (roles preserved).
 * @param {{ userId: string, email: string, name?: string, roles?: string[] }} opts
 */
export async function upsertInvitedUser({ userId, email, name, roles }) {
  if (!userId) throw new Error('userId is required');
  const collection = await getUsersCollection();
  const now = new Date();
  const existing = await collection.findOne({ userId });
  const normalizedRoles = normalizeRoles(roles?.length ? roles : existing?.roles || ['Patient']);

  const $set = {
    email: (email || existing?.email || '').trim().toLowerCase(),
    name: name || existing?.name || email || '',
    nickname: existing?.nickname || (email || '').split('@')[0] || '',
    picture: existing?.picture || null,
    emailVerified: Boolean(existing?.emailVerified),
    roles: normalizedRoles.length ? normalizedRoles : ['Patient'],
    updatedAt: now,
    invitedAt: existing?.invitedAt || now,
  };

  await collection.updateOne(
    { userId },
    {
      $set,
      $setOnInsert: {
        userId,
        blocked: false,
        createdAt: now,
        loginsCount: 0,
      },
    },
    { upsert: true }
  );

  return collection.findOne({ userId });
}
