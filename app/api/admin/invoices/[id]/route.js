import { NextResponse } from 'next/server';
import { getApiSession, hasAdminOrDoctorRole } from '../../../../../lib/api-auth';
import {
  getInvoiceById,
  toInvoiceView,
  voidInvoice,
  buildPatientInvoiceSnapshot,
} from '../../../../../lib/invoices';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await params;
    const doc = await getInvoiceById(id);
    if (!doc) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, invoice: toInvoiceView(doc) });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to load invoice', details: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await params;
    const body = await request.json();
    if (body.action === 'void') {
      const doc = await voidInvoice(id);
      return NextResponse.json({ success: true, invoice: toInvoiceView(doc) });
    }
    if (body.action === 'refreshPatient') {
      const doc = await getInvoiceById(id);
      if (!doc) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 });
      }
      if (doc.status === 'paid') {
        return NextResponse.json(
          { error: 'Cannot update a paid invoice' },
          { status: 400 }
        );
      }
      const patient = await buildPatientInvoiceSnapshot(doc.patientId);
      const { getInvoicesCollection } = await import('../../../../../lib/invoices');
      const collection = await getInvoicesCollection();
      await collection.updateOne(
        { _id: doc._id },
        { $set: { patient, updatedAt: new Date().toISOString() } }
      );
      const updated = await getInvoiceById(id);
      return NextResponse.json({ success: true, invoice: toInvoiceView(updated) });
    }
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to update invoice' },
      { status: 400 }
    );
  }
}
