import { NextResponse } from 'next/server';
import { featureDisabledResponse } from '../../../../lib/feature-flags';
import { getApiSession } from '../../../../lib/api-auth';
import {
  getFiservConfig,
  buildSaleCheckoutForm,
  formatChargeTotal,
} from '../../../../lib/fiserv-connect';
import {
  createPendingPayment,
  listPaymentsForPatient,
  listSavedCardsForPatient,
  getSavedCardForPatient,
  toPaymentView,
} from '../../../../lib/payments';
import { getMembershipOfferings } from '../../../../lib/membership-offerings';
import {
  getInvoiceById,
  getInvoiceByNumber,
  toInvoiceView,
  listInvoices,
  validateCouponForAmount,
} from '../../../../lib/invoices';

export const dynamic = 'force-dynamic';

/**
 * GET /api/payments/checkout — offerings, invoices due, saved cards, gateway status
 */
export async function GET(request) {
  const disabled = await featureDisabledResponse('checkout');
  if (disabled) return disabled;
  try {
    const session = await getApiSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const config = await getFiservConfig();
    const offerings = await getMembershipOfferings();
    const payableOfferings = (offerings || [])
      .filter((o) => o.active !== false)
      .map((o) => ({
        id: o.id,
        name: o.name,
        priceDisplay: o.priceDisplay || '',
        priceAmount: parsePriceAmount(o.priceAmount ?? o.priceDisplay),
        commitment: o.commitment || '',
      }))
      .filter((o) => o.priceAmount && o.priceAmount > 0);

    const openInvoices = await listInvoices({
      patientId: session.user.sub,
      status: 'sent',
      limit: 50,
    });

    const [savedCards, payments] = await Promise.all([
      listSavedCardsForPatient(session.user.sub),
      listPaymentsForPatient(session.user.sub),
    ]);

    const invoiceRef = new URL(request.url).searchParams.get('invoice');
    let invoice = null;
    if (invoiceRef) {
      let doc = await getInvoiceByNumber(invoiceRef);
      if (!doc) doc = await getInvoiceById(invoiceRef);
      if (doc && doc.patientId === session.user.sub) {
        invoice = toInvoiceView(doc);
      }
    }

    return NextResponse.json({
      success: true,
      enabled: Boolean(config.enabled && config.storeId && config.sharedSecret),
      currency: config.currency,
      offerings: payableOfferings,
      invoices: openInvoices.filter((i) => i.status === 'sent'),
      invoice,
      savedCards,
      payments: payments.filter((p) => p.status !== 'pending').slice(0, 20),
    });
  } catch (error) {
    console.error('[payments checkout] GET', error);
    return NextResponse.json(
      { error: 'Failed to load checkout', details: error.message },
      { status: 500 }
    );
  }
}

function parsePriceAmount(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (!value) return null;
  const cleaned = String(value).replace(/[^0-9.]/g, '');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * POST /api/payments/checkout
 * body: { amount?, offeringId?, invoiceId?, invoiceNumber?, couponCode?, description?, saveCard?, hosteddataid? }
 */
export async function POST(request) {
  const disabled = await featureDisabledResponse('checkout');
  if (disabled) return disabled;
  try {
    const session = await getApiSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const config = await getFiservConfig();
    if (!config.enabled || !config.storeId || !config.sharedSecret) {
      return NextResponse.json(
        { error: 'Online payments are not available yet.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    let amount = body.amount != null ? Number(body.amount) : null;
    let description = body.description || 'Serenitì payment';
    let offeringId = body.offeringId || null;
    let invoiceId = null;
    let invoiceNumber = null;
    let originalAmount = null;
    let discountAmount = 0;
    let couponCode = body.couponCode || null;

    if (body.invoiceId || body.invoiceNumber) {
      let inv = body.invoiceId
        ? await getInvoiceById(body.invoiceId)
        : await getInvoiceByNumber(body.invoiceNumber);
      if (!inv && body.invoiceId) {
        inv = await getInvoiceByNumber(body.invoiceId);
      }
      if (!inv) {
        return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
      }
      if (inv.patientId !== session.user.sub) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      if (inv.status === 'paid') {
        return NextResponse.json({ error: 'Invoice already paid' }, { status: 400 });
      }
      if (inv.status === 'void') {
        return NextResponse.json({ error: 'Invoice is void' }, { status: 400 });
      }
      amount = Number(inv.total);
      originalAmount = Number(inv.subtotal);
      discountAmount = Number(inv.discountAmount) || 0;
      description = `Invoice ${inv.invoiceNumber}`;
      invoiceId = inv._id.toString();
      invoiceNumber = inv.invoiceNumber;
      if (inv.couponCode && !couponCode) {
        couponCode = inv.couponCode;
      }
    } else if (offeringId) {
      const offerings = await getMembershipOfferings();
      const offering = (offerings || []).find((o) => o.id === offeringId);
      if (!offering) {
        return NextResponse.json({ error: 'Unknown offering' }, { status: 400 });
      }
      const offeringAmount = parsePriceAmount(offering.priceAmount ?? offering.priceDisplay);
      if (!offeringAmount) {
        return NextResponse.json(
          { error: 'This offering does not have a payable price configured' },
          { status: 400 }
        );
      }
      amount = offeringAmount;
      originalAmount = offeringAmount;
      description = offering.name || description;
    }

    // Apply / re-validate coupon for non-invoice or additional code
    if (couponCode && !invoiceId) {
      const validated = await validateCouponForAmount(couponCode, amount, {
        invoiceId: null,
      });
      if (!validated.ok) {
        return NextResponse.json({ error: validated.error }, { status: 400 });
      }
      originalAmount = amount;
      discountAmount = validated.discount;
      amount = validated.total;
      couponCode = validated.coupon.code;
    } else if (couponCode && invoiceId) {
      // Invoice may already include discount; if a different code sent, validate against subtotal
      const inv = await getInvoiceById(invoiceId);
      if (inv && couponCode !== inv.couponCode) {
        const validated = await validateCouponForAmount(couponCode, inv.subtotal, {
          invoiceId,
        });
        if (!validated.ok) {
          return NextResponse.json({ error: validated.error }, { status: 400 });
        }
        originalAmount = inv.subtotal;
        discountAmount = validated.discount;
        amount = validated.total;
        couponCode = validated.coupon.code;
      }
    }

    try {
      formatChargeTotal(amount);
    } catch {
      return NextResponse.json({ error: 'Enter a valid payment amount' }, { status: 400 });
    }

    const saveCard = Boolean(body.saveCard);
    let hosteddataid = body.hosteddataid || null;

    if (hosteddataid) {
      const card = await getSavedCardForPatient(session.user.sub, hosteddataid);
      if (!card) {
        return NextResponse.json({ error: 'Saved card not found' }, { status: 400 });
      }
    }

    const payment = await createPendingPayment({
      patientId: session.user.sub,
      patientEmail: session.user.email,
      patientName: session.user.name,
      amount,
      originalAmount,
      currency: config.currency,
      description,
      offeringId,
      invoiceId,
      invoiceNumber,
      couponCode,
      discountAmount,
      saveCardRequested: saveCard && !hosteddataid,
      useHostedDataId: hosteddataid,
    });

    if (invoiceId) {
      const { getInvoicesCollection } = await import('../../../../lib/invoices');
      const invoices = await getInvoicesCollection();
      await invoices.updateOne(
        { _id: (await getInvoiceById(invoiceId))._id },
        {
          $set: {
            paymentOid: payment.oid,
            updatedAt: new Date().toISOString(),
          },
        }
      );
    }

    const checkout = await buildSaleCheckoutForm({
      amount,
      oid: payment.oid,
      saveCard: saveCard && !hosteddataid,
      hosteddataid,
      customerEmail: session.user.email,
      customerName: session.user.name,
    });

    return NextResponse.json({
      success: true,
      payment: toPaymentView(payment),
      gatewayUrl: checkout.gatewayUrl,
      fields: checkout.fields,
    });
  } catch (error) {
    console.error('[payments checkout] POST', error);
    return NextResponse.json(
      { error: error.message || 'Failed to start checkout' },
      { status: 500 }
    );
  }
}
