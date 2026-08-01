import { NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import { saveCustomConsentResponse } from '../../../../../lib/consent-templates';

export async function POST(request) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const templateId = body.templateId;
    if (!templateId) {
      return NextResponse.json({ error: 'templateId is required' }, { status: 400 });
    }

    const form = await saveCustomConsentResponse(session.user.sub, templateId, {
      patientName: body.patientName,
      patientDOB: body.patientDOB,
      consentDate: body.consentDate,
      signature: body.signature,
      complete: body.complete === true,
    });

    return NextResponse.json({
      success: true,
      message: 'Custom consent saved successfully',
      data: form,
    });
  } catch (error) {
    console.error('❌ Error saving custom consent:', error);
    const status = error.message.includes('not') || error.message.includes('locked') ? 400 : 500;
    return NextResponse.json(
      { error: error.message || 'Failed to save custom consent', details: error.message },
      { status }
    );
  }
}
