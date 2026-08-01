import { NextResponse } from 'next/server';
import {
  getApiSession,
  hasAdminOrDoctorRole,
  hasAdminRole,
} from '../../../../lib/api-auth';
import {
  createCoupon,
  generateCouponCode,
  listCouponsForDoctor,
  toCouponView,
  getCouponsCollection,
  normalizeCouponCode,
} from '../../../../lib/invoices';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const mine = new URL(request.url).searchParams.get('mine') !== 'false';
    const createdBy =
      mine || !hasAdminRole(session.user) ? session.user.sub : null;

    const coupons = await listCouponsForDoctor(createdBy);
    return NextResponse.json({ success: true, coupons });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to list coupons', details: error.message },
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
    const coupon = await createCoupon({
      code: body.code || generateCouponCode('SRN'),
      type: body.type || 'percent',
      value: body.value,
      createdBy: session.user.sub,
      createdByName: session.user.name || session.user.email,
      invoiceId: body.invoiceId || null,
      invoiceNumber: body.invoiceNumber || null,
      maxUses: body.maxUses ?? null,
      expiresAt: body.expiresAt || null,
      minAmount: body.minAmount ?? null,
      active: body.active !== false,
    });

    return NextResponse.json({
      success: true,
      coupon: toCouponView(coupon),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to create coupon' },
      { status: 400 }
    );
  }
}

export async function PATCH(request) {
  try {
    const session = await getApiSession(request);
    if (!session?.user || !hasAdminOrDoctorRole(session.user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const code = normalizeCouponCode(body.code);
    if (!code) {
      return NextResponse.json({ error: 'code required' }, { status: 400 });
    }

    const collection = await getCouponsCollection();
    const existing = await collection.findOne({ code });
    if (!existing) {
      return NextResponse.json({ error: 'Coupon not found' }, { status: 404 });
    }
    if (
      existing.createdBy !== session.user.sub &&
      !hasAdminRole(session.user)
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const $set = { updatedAt: new Date().toISOString() };
    if (typeof body.active === 'boolean') $set.active = body.active;
    if (body.expiresAt !== undefined) $set.expiresAt = body.expiresAt;
    if (body.maxUses !== undefined) $set.maxUses = body.maxUses;

    await collection.updateOne({ code }, { $set });
    const updated = await collection.findOne({ code });
    return NextResponse.json({ success: true, coupon: toCouponView(updated) });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to update coupon' },
      { status: 400 }
    );
  }
}
