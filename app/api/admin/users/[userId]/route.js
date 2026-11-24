import { NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import {
  getUserById,
  setUserRoles,
  toAdminUserView,
  getUsersCollection,
  deleteUserById,
} from '../../../../../lib/users';
import { hasAnyRole, normalizeRoles, rolesFromAuth0User } from '../../../../../lib/roles';
import {
  deleteAuth0User,
  getManagementClient,
} from '../../../../../lib/auth0-management';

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

export async function DELETE(request, context) {
  try {
    const gate = await requireUserManager();
    if (gate.error) return gate.error;

    const params = await context.params;
    const userId = params?.userId ? decodeURIComponent(params.userId) : null;
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    if (gate.session.user.sub === userId) {
      return NextResponse.json(
        { error: 'You cannot delete your own account' },
        { status: 400 }
      );
    }

    const existing = await getUserById(userId);
    if (!existing) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    let auth0 = { deleted: false };
    try {
      const management = getManagementClient();
      auth0 = await deleteAuth0User(management, userId);
    } catch (err) {
      console.error('[Admin Delete User] Auth0 delete failed:', err);
      return NextResponse.json(
        {
          error:
            err.message ||
            err.body?.message ||
            'Failed to delete Auth0 user. Check Management API delete:users scope.',
        },
        { status: err.statusCode || err.status || 500 }
      );
    }

    const mongo = await deleteUserById(userId);

    return NextResponse.json({
      success: true,
      auth0,
      mongo,
      message: `Deleted ${existing.email || userId}. You can invite this email again.`,
    });
  } catch (error) {
    console.error('❌ Error deleting user:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete user' },
      { status: 500 }
    );
  }
}
