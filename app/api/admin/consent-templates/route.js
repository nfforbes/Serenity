import { NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import {
  createTemplate,
  isUserManager,
  listTemplatesForAdmin,
  toTemplateView,
} from '../../../../lib/consent-templates';

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    if (!isUserManager(session.user)) {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
    }

    const templates = await listTemplatesForAdmin({ includeInactive: true });
    return NextResponse.json({ success: true, templates });
  } catch (error) {
    console.error('❌ Error listing consent templates:', error);
    return NextResponse.json(
      { error: 'Failed to list templates', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    if (!isUserManager(session.user)) {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
    }

    const body = await request.json();
    const name = (body.name || '').trim();
    const bodyText = body.bodyText || '';
    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }
    if (!bodyText.trim()) {
      return NextResponse.json({ error: 'Body text is required' }, { status: 400 });
    }

    const doc = await createTemplate({
      name,
      bodyText,
      description: body.description || '',
      requiredForAll: Boolean(body.requiredForAll),
      createdBy: session.user.sub,
    });

    return NextResponse.json({ success: true, template: toTemplateView(doc) });
  } catch (error) {
    console.error('❌ Error creating consent template:', error);
    return NextResponse.json(
      { error: 'Failed to create template', details: error.message },
      { status: 500 }
    );
  }
}
