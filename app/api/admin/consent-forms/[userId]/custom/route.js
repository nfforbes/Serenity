import { NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import {
  isUserManager,
  listCustomFormsForAdminUser,
  setCustomFormAvailability,
} from '../../../../../../lib/consent-templates';

export async function GET(_request, context) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    if (!isUserManager(session.user)) {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
    }

    const params = await context.params;
    const userId = params?.userId ? decodeURIComponent(params.userId) : null;
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const forms = await listCustomFormsForAdminUser(userId);
    return NextResponse.json({ success: true, forms });
  } catch (error) {
    console.error('❌ Error listing custom consents for user:', error);
    return NextResponse.json(
      { error: 'Failed to list custom consent forms', details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request, context) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    if (!isUserManager(session.user)) {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
    }

    const params = await context.params;
    const userId = params?.userId ? decodeURIComponent(params.userId) : null;
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const body = await request.json();
    const templateId = body.templateId;
    if (!templateId) {
      return NextResponse.json({ error: 'templateId is required' }, { status: 400 });
    }

    const form = await setCustomFormAvailability(userId, templateId, {
      available: body.available,
      complete: body.complete,
    });

    return NextResponse.json({ success: true, form });
  } catch (error) {
    console.error('❌ Error updating custom consent assignment:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update custom consent', details: error.message },
      { status: 500 }
    );
  }
}
