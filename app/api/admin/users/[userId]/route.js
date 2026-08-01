import { NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import {
  getUserById,
  setUserRoles,
  toAdminUserView,
  getUsersCollection,
} from '../../../../../lib/users';
import { hasAnyRole, normalizeRoles, rolesFromAuth0User } from '../../../../../lib/roles';

async function requireUserManager() {
  const session = await getSession();

  if (!session?.user) {
    return { error: NextResponse.json({ error: 'Not authenticated' }, { status: 401 }) };
  }

  const roles = normalizeRoles(
    session.user.roles || session.user.groups || rolesFromAuth0User(session.user)
  );

  if (!hasAnyRole(roles, ['Admin', 'Doctor'])) {
    return { error: NextResponse.json({ error: 'Not authorized' }, { status: 403 }) };
  }

  return { session, roles };
}

export async function GET(request, context) {
  try {
    const gate = await requireUserManager();
    if (gate.error) return gate.error;

    const params = await context.params;
    const userId = params?.userId ? decodeURIComponent(params.userId) : null;
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const doc = await getUserById(userId);
    if (!doc) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ user: toAdminUserView(doc) });
  } catch (error) {
    console.error('❌ Error fetching user from Mongo:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user', details: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(request, context) {
  try {
    const gate = await requireUserManager();
    if (gate.error) return gate.error;

    const params = await context.params;
    const userId = params?.userId ? decodeURIComponent(params.userId) : null;
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const updates = await request.json();
    if (!updates) {
      return NextResponse.json({ error: 'Updates are required' }, { status: 400 });
    }

    if (updates.roles) {
      await setUserRoles(userId, updates.roles);
    }

    if (typeof updates.blocked === 'boolean') {
      const collection = await getUsersCollection();
      await collection.updateOne(
        { userId },
        { $set: { blocked: updates.blocked, updatedAt: new Date() } }
      );
    }

    const nameFields = {};
    if (typeof updates.name === 'string') nameFields.name = updates.name;
    if (typeof updates.nickname === 'string') nameFields.nickname = updates.nickname;
    if (Object.keys(nameFields).length) {
      const collection = await getUsersCollection();
      await collection.updateOne(
        { userId },
        { $set: { ...nameFields, updatedAt: new Date() } }
      );
    }

    const doc = await getUserById(userId);
    if (!doc) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ user: toAdminUserView(doc) });
  } catch (error) {
    console.error('❌ Error updating user in Mongo:', error);
    return NextResponse.json(
      { error: 'Failed to update user', details: error.message },
      { status: 500 }
    );
  }
}
