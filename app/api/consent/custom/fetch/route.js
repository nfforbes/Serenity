import { NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import { listVisibleCustomFormsForUser } from '../../../../../lib/consent-templates';

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const forms = await listVisibleCustomFormsForUser(session.user.sub);
    return NextResponse.json({ success: true, forms });
  } catch (error) {
    console.error('❌ Error fetching custom consents:', error);
    return NextResponse.json(
      { error: 'Failed to fetch custom consent forms', details: error.message },
      { status: 500 }
    );
  }
}
