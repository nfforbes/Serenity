import { NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import { getBuiltInFormsWithOverrides } from '../../../../lib/consent-templates';

/**
 * Authenticated patients/admins: built-in consent form text (defaults + overrides).
 */
export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const forms = await getBuiltInFormsWithOverrides();
    return NextResponse.json({
      success: true,
      forms: forms.map((f) => ({
        id: f.id,
        title: f.title,
        description: f.description,
        content: f.content,
        hasCustomFields: f.hasCustomFields,
        active: f.active !== false,
      })),
    });
  } catch (error) {
    console.error('❌ Error fetching built-in consent forms:', error);
    return NextResponse.json(
      { error: 'Failed to fetch built-in forms', details: error.message },
      { status: 500 }
    );
  }
}
