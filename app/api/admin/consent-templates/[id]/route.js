import { NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import {
  deleteTemplate,
  getTemplateById,
  isUserManager,
  toTemplateView,
  updateTemplate,
  upsertSystemTemplate,
} from '../../../../../lib/consent-templates';
import { getBuiltInConsentForm } from '../../../../../lib/built-in-consent-forms';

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
    const id = params.id;

    if (typeof id === 'string' && id.startsWith('system:')) {
      const systemKey = id.slice('system:'.length);
      const def = getBuiltInConsentForm(systemKey);
      if (!def) {
        return NextResponse.json({ error: 'Template not found' }, { status: 404 });
      }
      return NextResponse.json({
        success: true,
        template: {
          id,
          name: def.title,
          bodyText: def.content,
          description: def.description || '',
          active: true,
          requiredForAll: true,
          systemKey,
          isSystem: true,
          createdBy: null,
          createdAt: null,
          updatedAt: null,
        },
      });
    }

    const doc = await getTemplateById(id);
    if (!doc) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, template: toTemplateView(doc) });
  } catch (error) {
    console.error('❌ Error fetching consent template:', error);
    return NextResponse.json(
      { error: 'Failed to fetch template', details: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(request, context) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    if (!isUserManager(session.user)) {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
    }

    const params = await context.params;
    const id = params.id;
    const updates = await request.json();

    let doc;
    if (typeof id === 'string' && id.startsWith('system:')) {
      const systemKey = id.slice('system:'.length);
      doc = await upsertSystemTemplate(systemKey, updates, {
        updatedBy: session.user.sub,
      });
    } else {
      const existing = await getTemplateById(id);
      if (!existing) {
        return NextResponse.json({ error: 'Template not found' }, { status: 404 });
      }
      if (existing.systemKey) {
        doc = await upsertSystemTemplate(existing.systemKey, updates, {
          updatedBy: session.user.sub,
        });
      } else {
        doc = await updateTemplate(id, updates);
      }
    }

    if (!doc) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, template: toTemplateView(doc) });
  } catch (error) {
    console.error('❌ Error updating consent template:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update template', details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, context) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    if (!isUserManager(session.user)) {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
    }

    const params = await context.params;
    const id = params.id;

    if (typeof id === 'string' && id.startsWith('system:')) {
      return NextResponse.json(
        { error: 'System consent forms cannot be deleted' },
        { status: 400 }
      );
    }

    try {
      const ok = await deleteTemplate(id);
      if (!ok) {
        return NextResponse.json({ error: 'Template not found' }, { status: 404 });
      }
    } catch (err) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('❌ Error deleting consent template:', error);
    return NextResponse.json(
      { error: 'Failed to delete template', details: error.message },
      { status: 500 }
    );
  }
}
