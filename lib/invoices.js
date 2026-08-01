import { ObjectId } from 'mongodb';
import { getCollection, getDatabase } from './mongodb';
import { getUserById } from './users';

export const INVOICES_COLLECTION = 'invoices';
export const COUPONS_COLLECTION = 'coupons';

let indexesEnsured = false;

export async function getInvoicesCollection() {
  const collection = await getCollection(INVOICES_COLLECTION);
  if (!indexesEnsured) {
    indexesEnsured = true;
    Promise.all([
      collection.createIndex({ invoiceNumber: 1 }, { unique: true }),
      collection.createIndex({ patientId: 1, createdAt: -1 }),
      collection.createIndex({ createdBy: 1, createdAt: -1 }),
      collection.createIndex({ status: 1, createdAt: -1 }),
    ]).catch(() => {});
  }
  return collection;
}

export async function getCouponsCollection() {
  const collection = await getCollection(COUPONS_COLLECTION);
  collection.createIndex({ code: 1 }, { unique: true }).catch(() => {});
  collection.createIndex({ createdBy: 1, createdAt: -1 }).catch(() => {});
  return collection;
}

export async function nextInvoiceNumber() {
  const db = await getDatabase();
  const counters = db.collection('counters');
  const year = new Date().getFullYear();
  const key = `invoice_${year}`;
  const result = await counters.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  // Driver may return document directly or under .value
  const doc = result && result.seq != null ? result : result?.value;
  const seq = doc?.seq || 1;
  return `INV-${year}-${String(seq).padStart(4, '0')}`;
}

/**
 * Build bill-to snapshot from users + profiles collections.
 */
export async function buildPatientInvoiceSnapshot(patientId) {
  const user = await getUserById(patientId);
  const db = await getDatabase();
  const profile = await db.collection('profiles').findOne({ userId: patientId });

  const name =
    profile?.name ||
    user?.name ||
    [profile?.firstName, profile?.lastName].filter(Boolean).join(' ') ||
    '';
  const email = profile?.preferredEmail || user?.email || profile?.userEmail || '';
  const phone = profile?.preferredPhone || profile?.phone || '';
  const address = profile?.homeAddress || profile?.address || '';
  const parish = profile?.parish || '';
  const dateOfBirth = profile?.dateOfBirth || '';

  return {
    patientId,
    name: name || email || patientId,
    email,
    phone,
    address,
    parish,
    dateOfBirth,
    sex: profile?.sex || '',
  };
}

export function normalizeLineItems(items = []) {
  return (Array.isArray(items) ? items : [])
    .map((item) => {
      const quantity = Math.max(1, Number(item.quantity) || 1);
      const unitPrice = Number(Number(item.unitPrice || 0).toFixed(2));
      const amount = Number((quantity * unitPrice).toFixed(2));
      return {
        description: String(item.description || '').trim() || 'Service',
        quantity,
        unitPrice,
        amount,
      };
    })
    .filter((i) => i.unitPrice >= 0);
}

export function sumLineItems(lineItems) {
  return Number(
    lineItems.reduce((sum, i) => sum + (Number(i.amount) || 0), 0).toFixed(2)
  );
}

export function toInvoiceView(doc) {
  if (!doc) return null;
  return {
    id: doc._id?.toString?.() || String(doc._id),
    invoiceNumber: doc.invoiceNumber,
    patientId: doc.patientId,
    patient: doc.patient || null,
    createdBy: doc.createdBy,
    createdByName: doc.createdByName || null,
    createdByEmail: doc.createdByEmail || null,
    lineItems: doc.lineItems || [],
    subtotal: doc.subtotal,
    discountAmount: doc.discountAmount || 0,
    couponCode: doc.couponCode || null,
    couponId: doc.couponId || null,
    total: doc.total,
    currency: doc.currency || '840',
    status: doc.status,
    notes: doc.notes || '',
    dueDate: doc.dueDate || null,
    paymentOid: doc.paymentOid || null,
    paidAt: doc.paidAt || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function toCouponView(doc) {
  if (!doc) return null;
  return {
    id: doc._id?.toString?.() || String(doc._id),
    code: doc.code,
    type: doc.type,
    value: doc.value,
    createdBy: doc.createdBy,
    createdByName: doc.createdByName || null,
    invoiceId: doc.invoiceId || null,
    invoiceNumber: doc.invoiceNumber || null,
    maxUses: doc.maxUses ?? null,
    usedCount: doc.usedCount || 0,
    expiresAt: doc.expiresAt || null,
    active: doc.active !== false,
    minAmount: doc.minAmount ?? null,
    createdAt: doc.createdAt,
  };
}

export function normalizeCouponCode(code) {
  return String(code || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

export function generateCouponCode(prefix = 'SRN') {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${rand}`;
}

/**
 * Compute discount for a subtotal given a coupon doc.
 */
export function computeDiscount(subtotal, coupon) {
  const base = Number(subtotal) || 0;
  if (!coupon || !coupon.active) return 0;
  if (coupon.minAmount != null && base < Number(coupon.minAmount)) return 0;
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) return 0;
  if (coupon.maxUses != null && (coupon.usedCount || 0) >= coupon.maxUses) return 0;

  let discount = 0;
  if (coupon.type === 'percent') {
    discount = (base * Number(coupon.value)) / 100;
  } else {
    discount = Number(coupon.value) || 0;
  }
  discount = Math.min(base, Math.max(0, discount));
  return Number(discount.toFixed(2));
}

export async function createCoupon({
  code,
  type = 'percent',
  value,
  createdBy,
  createdByName,
  invoiceId = null,
  invoiceNumber = null,
  maxUses = null,
  expiresAt = null,
  minAmount = null,
  active = true,
}) {
  const collection = await getCouponsCollection();
  const normalized = normalizeCouponCode(code) || generateCouponCode();
  const existing = await collection.findOne({ code: normalized });
  if (existing) {
    throw new Error(`Coupon code ${normalized} already exists`);
  }

  const couponType = type === 'fixed' ? 'fixed' : 'percent';
  const numValue = Number(value);
  if (!Number.isFinite(numValue) || numValue <= 0) {
    throw new Error('Coupon value must be a positive number');
  }
  if (couponType === 'percent' && numValue > 100) {
    throw new Error('Percent coupon cannot exceed 100');
  }

  const now = new Date().toISOString();
  const doc = {
    code: normalized,
    type: couponType,
    value: numValue,
    createdBy,
    createdByName: createdByName || null,
    invoiceId: invoiceId || null,
    invoiceNumber: invoiceNumber || null,
    maxUses: maxUses != null ? Number(maxUses) : null,
    usedCount: 0,
    expiresAt: expiresAt || null,
    minAmount: minAmount != null ? Number(minAmount) : null,
    active: active !== false,
    createdAt: now,
    updatedAt: now,
  };
  const result = await collection.insertOne(doc);
  return { ...doc, _id: result.insertedId };
}

export async function getCouponByCode(code) {
  const collection = await getCouponsCollection();
  return collection.findOne({ code: normalizeCouponCode(code) });
}

export async function getCouponById(id) {
  if (!id || !ObjectId.isValid(id)) return null;
  const collection = await getCouponsCollection();
  return collection.findOne({ _id: new ObjectId(id) });
}

export async function listCouponsForDoctor(createdBy, { limit = 100 } = {}) {
  const collection = await getCouponsCollection();
  const query = createdBy ? { createdBy } : {};
  const docs = await collection.find(query).sort({ createdAt: -1 }).limit(limit).toArray();
  return docs.map(toCouponView);
}

export async function createInvoice({
  patientId,
  createdBy,
  createdByName,
  createdByEmail,
  lineItems,
  currency = '840',
  notes = '',
  dueDate = null,
  couponCode = null,
  status = 'sent',
}) {
  const collection = await getInvoicesCollection();
  const patient = await buildPatientInvoiceSnapshot(patientId);
  const items = normalizeLineItems(lineItems);
  if (!items.length) {
    throw new Error('Add at least one line item');
  }

  const subtotal = sumLineItems(items);
  let discountAmount = 0;
  let couponId = null;
  let appliedCode = null;

  if (couponCode) {
    const coupon = await getCouponByCode(couponCode);
    if (!coupon) throw new Error('Coupon not found');
    if (!coupon.active) throw new Error('Coupon is inactive');
    discountAmount = computeDiscount(subtotal, coupon);
    couponId = coupon._id.toString();
    appliedCode = coupon.code;
  }

  const total = Number(Math.max(0, subtotal - discountAmount).toFixed(2));
  const invoiceNumber = await nextInvoiceNumber();
  const now = new Date().toISOString();

  const doc = {
    invoiceNumber,
    patientId,
    patient,
    createdBy,
    createdByName: createdByName || null,
    createdByEmail: createdByEmail || null,
    lineItems: items,
    subtotal,
    discountAmount,
    couponCode: appliedCode,
    couponId,
    total,
    currency,
    status,
    notes: String(notes || '').trim(),
    dueDate: dueDate || null,
    paymentOid: null,
    paidAt: null,
    createdAt: now,
    updatedAt: now,
  };

  const result = await collection.insertOne(doc);
  return { ...doc, _id: result.insertedId };
}

export async function getInvoiceById(id) {
  if (!id || !ObjectId.isValid(id)) return null;
  const collection = await getInvoicesCollection();
  return collection.findOne({ _id: new ObjectId(id) });
}

export async function getInvoiceByNumber(invoiceNumber) {
  if (!invoiceNumber) return null;
  const collection = await getInvoicesCollection();
  return collection.findOne({ invoiceNumber: String(invoiceNumber) });
}

export async function listInvoices({
  createdBy = null,
  patientId = null,
  status = null,
  limit = 100,
} = {}) {
  const collection = await getInvoicesCollection();
  const query = {};
  if (createdBy) query.createdBy = createdBy;
  if (patientId) query.patientId = patientId;
  if (status) query.status = status;
  const docs = await collection.find(query).sort({ createdAt: -1 }).limit(limit).toArray();
  return docs.map(toInvoiceView);
}

export async function markInvoicePaid(invoiceId, { paymentOid, paidAt } = {}) {
  const collection = await getInvoicesCollection();
  const filter = ObjectId.isValid(invoiceId)
    ? { _id: new ObjectId(invoiceId) }
    : { invoiceNumber: invoiceId };
  await collection.updateOne(filter, {
    $set: {
      status: 'paid',
      paymentOid: paymentOid || null,
      paidAt: paidAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  });
  return collection.findOne(filter);
}

export async function voidInvoice(invoiceId) {
  const collection = await getInvoicesCollection();
  if (!ObjectId.isValid(invoiceId)) return null;
  await collection.updateOne(
    { _id: new ObjectId(invoiceId), status: { $ne: 'paid' } },
    {
      $set: {
        status: 'void',
        updatedAt: new Date().toISOString(),
      },
    }
  );
  return collection.findOne({ _id: new ObjectId(invoiceId) });
}

/**
 * Validate coupon for an invoice/checkout amount.
 * If coupon is locked to an invoice, invoiceId must match.
 */
export async function validateCouponForAmount(code, amount, { invoiceId = null } = {}) {
  const coupon = await getCouponByCode(code);
  if (!coupon) return { ok: false, error: 'Invalid coupon code' };
  if (!coupon.active) return { ok: false, error: 'Coupon is inactive' };
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    return { ok: false, error: 'Coupon has expired' };
  }
  if (coupon.maxUses != null && (coupon.usedCount || 0) >= coupon.maxUses) {
    return { ok: false, error: 'Coupon has reached its usage limit' };
  }
  if (coupon.invoiceId && invoiceId && coupon.invoiceId !== invoiceId) {
    return { ok: false, error: 'Coupon is not valid for this invoice' };
  }
  if (coupon.invoiceId && !invoiceId) {
    return { ok: false, error: 'This coupon is restricted to a specific invoice' };
  }
  const discount = computeDiscount(amount, coupon);
  if (discount <= 0 && coupon.minAmount) {
    return {
      ok: false,
      error: `Minimum amount for this coupon is ${coupon.minAmount}`,
    };
  }
  return {
    ok: true,
    coupon,
    discount,
    total: Number(Math.max(0, amount - discount).toFixed(2)),
  };
}

export async function incrementCouponUse(couponIdOrCode) {
  const collection = await getCouponsCollection();
  if (ObjectId.isValid(couponIdOrCode)) {
    await collection.updateOne(
      { _id: new ObjectId(couponIdOrCode) },
      { $inc: { usedCount: 1 }, $set: { updatedAt: new Date().toISOString() } }
    );
    return;
  }
  await collection.updateOne(
    { code: normalizeCouponCode(couponIdOrCode) },
    { $inc: { usedCount: 1 }, $set: { updatedAt: new Date().toISOString() } }
  );
}
