import { ObjectId } from 'mongodb';
import { randomUUID } from 'crypto';
import { getCollection } from './mongodb';

export const PAYMENTS_COLLECTION = 'payments';
export const SAVED_CARDS_COLLECTION = 'savedCards';

let indexesEnsured = false;

export async function getPaymentsCollection() {
  const collection = await getCollection(PAYMENTS_COLLECTION);
  if (!indexesEnsured) {
    indexesEnsured = true;
    Promise.all([
      collection.createIndex({ oid: 1 }, { unique: true }),
      collection.createIndex({ patientId: 1, createdAt: -1 }),
      collection.createIndex({ status: 1, createdAt: -1 }),
    ]).catch(() => {});
  }
  return collection;
}

export async function getSavedCardsCollection() {
  const collection = await getCollection(SAVED_CARDS_COLLECTION);
  collection.createIndex({ patientId: 1 }).catch(() => {});
  collection.createIndex({ hosteddataid: 1 }, { unique: true, sparse: true }).catch(() => {});
  return collection;
}

/** Generate Connect-safe oid (A-Z a-z 0-9 -), max 78 chars */
export function generatePaymentOid(prefix = 'SRN') {
  const id = randomUUID().replace(/[^a-zA-Z0-9-]/g, '');
  return `${prefix}-${id}`.slice(0, 78);
}

export function toPaymentView(doc) {
  if (!doc) return null;
  return {
    id: doc._id?.toString?.() || String(doc._id),
    oid: doc.oid,
    patientId: doc.patientId,
    patientEmail: doc.patientEmail || null,
    amount: doc.amount,
    currency: doc.currency,
    description: doc.description || null,
    offeringId: doc.offeringId || null,
    invoiceId: doc.invoiceId || null,
    invoiceNumber: doc.invoiceNumber || null,
    couponCode: doc.couponCode || null,
    discountAmount: doc.discountAmount || 0,
    status: doc.status,
    saveCardRequested: Boolean(doc.saveCardRequested),
    hosteddataid: doc.hosteddataid || null,
    approvalCode: doc.approvalCode || null,
    cardBrand: doc.cardBrand || null,
    cardLast4: doc.cardLast4 || null,
    ipgTransactionId: doc.ipgTransactionId || null,
    createdAt: doc.createdAt || null,
    updatedAt: doc.updatedAt || null,
    paidAt: doc.paidAt || null,
  };
}

export function toSavedCardView(doc) {
  if (!doc) return null;
  return {
    id: doc._id?.toString?.() || String(doc._id),
    hosteddataid: doc.hosteddataid,
    cardBrand: doc.cardBrand || null,
    cardLast4: doc.cardLast4 || null,
    expMonth: doc.expMonth || null,
    expYear: doc.expYear || null,
    createdAt: doc.createdAt || null,
  };
}

export async function createPendingPayment({
  patientId,
  patientEmail,
  patientName,
  amount,
  currency,
  description,
  offeringId = null,
  saveCardRequested = false,
  useHostedDataId = null,
  invoiceId = null,
  invoiceNumber = null,
  couponCode = null,
  discountAmount = 0,
  originalAmount = null,
}) {
  const collection = await getPaymentsCollection();
  const oid = generatePaymentOid();
  const now = new Date().toISOString();
  const doc = {
    oid,
    patientId,
    patientEmail: patientEmail || null,
    patientName: patientName || null,
    amount: Number(Number(amount).toFixed(2)),
    originalAmount:
      originalAmount != null ? Number(Number(originalAmount).toFixed(2)) : null,
    currency,
    description: description || null,
    offeringId,
    invoiceId: invoiceId || null,
    invoiceNumber: invoiceNumber || null,
    couponCode: couponCode || null,
    discountAmount: Number(discountAmount) || 0,
    status: 'pending',
    saveCardRequested: Boolean(saveCardRequested),
    useHostedDataId: useHostedDataId || null,
    hosteddataid: null,
    approvalCode: null,
    cardBrand: null,
    cardLast4: null,
    ipgTransactionId: null,
    rawResponse: null,
    createdAt: now,
    updatedAt: now,
    paidAt: null,
  };
  await collection.insertOne(doc);
  return doc;
}

export async function getPaymentByOid(oid) {
  if (!oid) return null;
  const collection = await getPaymentsCollection();
  return collection.findOne({ oid: String(oid) });
}

export async function listPaymentsForPatient(patientId) {
  const collection = await getPaymentsCollection();
  const docs = await collection
    .find({ patientId })
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray();
  return docs.map(toPaymentView);
}

function extractLast4(cardnumber) {
  if (!cardnumber) return null;
  const digits = String(cardnumber).replace(/\D/g, '');
  if (digits.length >= 4) return digits.slice(-4);
  const m = String(cardnumber).match(/(\d{4})\s*$/);
  return m ? m[1] : null;
}

/**
 * Apply gateway response to payment + optionally vault card.
 */
export async function applyGatewayResponse(payload, { hashValid }) {
  const oid = payload.oid;
  if (!oid) return null;

  const collection = await getPaymentsCollection();
  const payment = await collection.findOne({ oid: String(oid) });
  if (!payment) return null;

  const approved = hashValid && isStatusApproved(payload);
  const now = new Date().toISOString();
  const hosteddataid = payload.hosteddataid || payload.hostedDataId || null;
  const cardBrand = payload.ccbrand || payload.paymentMethod || null;
  const cardLast4 = extractLast4(payload.cardnumber || payload.cardNumber);

  const update = {
    status: approved ? 'paid' : payment.status === 'paid' ? 'paid' : 'failed',
    approvalCode: payload.approval_code || null,
    ipgTransactionId: payload.ipgTransactionId || payload.tdate || null,
    cardBrand,
    cardLast4,
    hosteddataid: hosteddataid || payment.hosteddataid || null,
    rawResponse: payload,
    updatedAt: now,
    hashValid: Boolean(hashValid),
  };
  if (approved) {
    update.paidAt = now;
  }

  await collection.updateOne({ oid: String(oid) }, { $set: update });

  if (approved && payment.saveCardRequested && hosteddataid && payment.patientId) {
    await upsertSavedCard({
      patientId: payment.patientId,
      patientEmail: payment.patientEmail,
      hosteddataid,
      cardBrand,
      cardLast4,
      expMonth: payload.expmonth || null,
      expYear: payload.expyear || null,
    });
  }

  if (approved && payment.invoiceId) {
    try {
      const { markInvoicePaid, incrementCouponUse } = await import('./invoices');
      await markInvoicePaid(payment.invoiceId, {
        paymentOid: payment.oid,
        paidAt: now,
      });
      if (payment.couponCode) {
        await incrementCouponUse(payment.couponCode);
      }
    } catch (err) {
      console.warn('[payments] invoice mark paid failed:', err.message);
    }
  }

  return collection.findOne({ oid: String(oid) });
}

function isStatusApproved(payload) {
  const code = String(payload?.approval_code || '');
  const status = String(payload?.status || '').toUpperCase();
  if (status === 'APPROVED') return true;
  if (code.startsWith('Y:')) return true;
  return false;
}

export async function upsertSavedCard({
  patientId,
  patientEmail,
  hosteddataid,
  cardBrand,
  cardLast4,
  expMonth,
  expYear,
}) {
  const collection = await getSavedCardsCollection();
  const now = new Date().toISOString();
  await collection.updateOne(
    { hosteddataid },
    {
      $set: {
        patientId,
        patientEmail: patientEmail || null,
        hosteddataid,
        cardBrand,
        cardLast4,
        expMonth,
        expYear,
        updatedAt: now,
      },
      $setOnInsert: { createdAt: now },
    },
    { upsert: true }
  );
}

export async function listSavedCardsForPatient(patientId) {
  const collection = await getSavedCardsCollection();
  const docs = await collection.find({ patientId }).sort({ createdAt: -1 }).toArray();
  return docs.map(toSavedCardView);
}

export async function getSavedCardForPatient(patientId, hosteddataid) {
  const collection = await getSavedCardsCollection();
  return collection.findOne({ patientId, hosteddataid });
}

export async function deleteSavedCard(patientId, idOrHosted) {
  const collection = await getSavedCardsCollection();
  if (ObjectId.isValid(idOrHosted)) {
    return collection.deleteOne({
      patientId,
      _id: new ObjectId(idOrHosted),
    });
  }
  return collection.deleteOne({ patientId, hosteddataid: idOrHosted });
}
