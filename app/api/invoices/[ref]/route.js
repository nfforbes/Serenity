import { NextResponse } from 'next/server';
import { getApiSession } from '../../../../lib/api-auth';
import {
  getInvoiceByNumber,
  getInvoiceById,
  toInvoiceView,
  validateCouponForAmount,
} from '../../../../lib/invoices';

export const dynamic = 'force-dynamic';

/**
 * GET /api/invoices/[ref] — patient views own invoice (by id or invoice number)
 */
export async function GET(request, { params }) {
  try {
    const session = await getApiSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { ref } = await params;
    let doc = await getInvoiceByNumber(ref);
    if (!doc) doc = await getInvoiceById(ref);
    if (!doc) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    if (doc.patientId !== session.user.sub) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json({ success: true, invoice: toInvoiceView(doc) });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to load invoice', details: error.message },
      { status: 500 }
    );
  }
}
