import { NextResponse } from 'next/server';
import {
  getApiSession,
  hasAdminOrDoctorRole,
  hasAdminRole,
} from '../../../../lib/api-auth';
import {
  createInvoice,
  listInvoices,
  toInvoiceView,
  createCoupon,
  generateCouponCode,
  getCouponsCollection,
} from '../../../../lib/invoices';
import { getFiservConfig } from '../../../../lib/fiserv-connect';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get('patientId') || null;
    const status = searchParams.get('status') || null;
    const mine = searchParams.get('mine') === 'true';

    const createdBy =
      mine || !hasAdminRole(session.user) ? session.user.sub : null;

    const invoices = await listInvoices({
      createdBy,
      patientId,
      status,
      limit: 200,
    });

    return NextResponse.json({ success: true, invoices });
  } catch (error) {
    console.error('[invoices] GET', error);
    return NextResponse.json(
      { error: 'Failed to list invoices', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const patientId = body.patientId;
    if (!patientId) {
      return NextResponse.json({ error: 'patientId is required' }, { status: 400 });
    }

    const fiserv = await getFiservConfig();
    const currency = body.currency || fiserv.currency || '840';

    let couponCode = body.couponCode || null;
    let createdCoupon = null;

    if (body.createCoupon) {
      const c = body.createCoupon;
      createdCoupon = await createCoupon({
        code: c.code || generateCouponCode('INV'),
        type: c.type || 'percent',
        value: c.value,
        createdBy: session.user.sub,
        createdByName: session.user.name || session.user.email,
        maxUses: c.maxUses ?? 1,
        expiresAt: c.expiresAt || null,
        minAmount: c.minAmount ?? null,
        active: true,
      });
      couponCode = createdCoupon.code;
    }

    const invoice = await createInvoice({
      patientId,
      createdBy: session.user.sub,
      createdByName: session.user.name || null,
      createdByEmail: session.user.email || null,
      lineItems: body.lineItems,
      currency,
      notes: body.notes || '',
      dueDate: body.dueDate || null,
      couponCode,
      status: body.status || 'sent',
    });

    if (createdCoupon) {
      const coupons = await getCouponsCollection();
      await coupons.updateOne(
        { _id: createdCoupon._id },
        {
          $set: {
            invoiceId: invoice._id.toString(),
            invoiceNumber: invoice.invoiceNumber,
            updatedAt: new Date().toISOString(),
          },
        }
      );
    }

    return NextResponse.json({
      success: true,
      invoice: toInvoiceView(invoice),
      coupon: createdCoupon
        ? {
            code: createdCoupon.code,
            type: createdCoupon.type,
            value: createdCoupon.value,
          }
        : couponCode
          ? { code: couponCode }
          : null,
    });
  } catch (error) {
    console.error('[invoices] POST', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create invoice' },
      { status: 400 }
    );
  }
}
