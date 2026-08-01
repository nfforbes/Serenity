import { NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import { listUsers, setUserRoles, getUserById, toAdminUserView, getUsersCollection } from '../../../../lib/users';
import { hasAnyRole, normalizeRoles, rolesFromAuth0User } from '../../../../lib/roles';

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

export async function GET(request) {
  try {
    const gate = await requireUserManager();
    if (gate.error) return gate.error;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || 'all';
    const page = parseInt(searchParams.get('page'), 10) || 0;
    const perPage = parseInt(searchParams.get('per_page'), 10) || 20;
    const sort = searchParams.get('sort') || 'createdAt';
    const direction = searchParams.get('direction') || '-1';

    const result = await listUsers({
      search,
      status,
      page,
      perPage,
      sort,
      direction,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('❌ Error fetching users from Mongo:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch users',
        details: error.message,
        users: [],
        total: 0,
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const gate = await requireUserManager();
    if (gate.error) return gate.error;

    const body = await request.json();
    const { userId, updates } = body;

    if (!userId || !updates) {
      return NextResponse.json(
        { error: 'User ID and updates are required' },
        { status: 400 }
      );
    }

    if (updates.roles) {
      const doc = await setUserRoles(userId, updates.roles);
      return NextResponse.json({ user: toAdminUserView(doc) });
    }

    if (typeof updates.blocked === 'boolean') {
      const collection = await getUsersCollection();
      await collection.updateOne(
        { userId },
        { $set: { blocked: updates.blocked, updatedAt: new Date() } }
      );
      const doc = await getUserById(userId);
      return NextResponse.json({ user: toAdminUserView(doc) });
    }

    return NextResponse.json(
      { error: 'No supported updates provided (roles, blocked)' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json(
      { error: 'Failed to update user', details: error.message },
      { status: 500 }
    );
  }
}
