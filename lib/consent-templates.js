import { ObjectId } from 'mongodb';
import { getDatabase } from './mongodb';
import { hasAnyRole, normalizeRoles, rolesFromAuth0User } from './roles';
import {
  BUILT_IN_CONSENT_FORMS,
  getBuiltInConsentForm,
} from './built-in-consent-forms';

export const TEMPLATES_COLLECTION = 'consentTemplates';
export const RESPONSES_COLLECTION = 'consentResponses';

export async function getConsentTemplatesCollection() {
  const db = await getDatabase();
  const collection = db.collection(TEMPLATES_COLLECTION);
  collection.createIndex({ active: 1, requiredForAll: 1 }).catch(() => {});
  collection.createIndex({ systemKey: 1 }, { unique: true, sparse: true }).catch(() => {});
  return collection;
}

export async function getConsentResponsesCollection() {
  const db = await getDatabase();
  const collection = db.collection(RESPONSES_COLLECTION);
  collection
    .createIndex({ userId: 1, templateId: 1 }, { unique: true })
    .catch(() => {});
  return collection;
}

export function sessionRoles(user) {
  return normalizeRoles(user?.roles || user?.groups || rolesFromAuth0User(user));
}

export function isUserManager(user) {
  return hasAnyRole(sessionRoles(user), ['Admin', 'Doctor']);
}

export function toTemplateView(doc) {
  if (!doc) return null;
  const systemKey = doc.systemKey || null;
  return {
    id: doc._id.toString(),
    name: doc.name || '',
    bodyText: doc.bodyText || '',
    description: doc.description || '',
    active: doc.active !== false,
    requiredForAll: Boolean(doc.requiredForAll),
    systemKey,
    isSystem: Boolean(systemKey),
    createdBy: doc.createdBy || null,
    createdAt: doc.createdAt || null,
    updatedAt: doc.updatedAt || null,
  };
}

function builtInToTemplateView(def, overrideDoc = null) {
  if (overrideDoc) {
    return {
      ...toTemplateView(overrideDoc),
      // Keep built-in description fallback if override omitted it
      description: overrideDoc.description || def.description || '',
    };
  }
  return {
    id: `system:${def.id}`,
    name: def.title,
    bodyText: def.content,
    description: def.description || '',
    active: true,
    requiredForAll: true,
    systemKey: def.id,
    isSystem: true,
    createdBy: null,
    createdAt: null,
    updatedAt: null,
  };
}

export function toResponseView(doc, template = null) {
  if (!doc) return null;
  return {
    id: doc._id?.toString?.() || null,
    userId: doc.userId,
    templateId: doc.templateId?.toString?.() || String(doc.templateId),
    name: doc.nameSnapshot || template?.name || '',
    bodyText: doc.bodyTextSnapshot || template?.bodyText || '',
    nameSnapshot: doc.nameSnapshot || '',
    bodyTextSnapshot: doc.bodyTextSnapshot || '',
    patientName: doc.patientName || '',
    patientDOB: doc.patientDOB || '',
    consentDate: doc.consentDate || '',
    signature: doc.signature || null,
    complete: Boolean(doc.complete),
    available: doc.available !== false,
    createdAt: doc.createdAt || null,
    updatedAt: doc.updatedAt || null,
    type: 'custom',
  };
}

/**
 * Forms visible to a patient: active requiredForAll + assigned available responses.
 */
export async function listVisibleCustomFormsForUser(userId) {
  const templatesCol = await getConsentTemplatesCollection();
  const responsesCol = await getConsentResponsesCollection();

  const [requiredTemplates, assignedResponses] = await Promise.all([
    templatesCol.find({ active: true, requiredForAll: true, systemKey: { $exists: false } }).toArray(),
    responsesCol.find({ userId, available: true }).toArray(),
  ]);

  const assignedTemplateIds = assignedResponses.map((r) => {
    try {
      return new ObjectId(r.templateId);
    } catch {
      return null;
    }
  }).filter(Boolean);

  const assignedTemplates = assignedTemplateIds.length
    ? await templatesCol
        .find({
          _id: { $in: assignedTemplateIds },
          active: true,
          requiredForAll: { $ne: true },
          systemKey: { $exists: false },
        })
        .toArray()
    : [];

  const templateById = new Map();
  for (const t of [...requiredTemplates, ...assignedTemplates]) {
    templateById.set(t._id.toString(), t);
  }

  const responseByTemplateId = new Map();
  for (const r of assignedResponses) {
    responseByTemplateId.set(String(r.templateId), r);
  }

  // Ensure requiredForAll templates have (or will create) response visibility
  const forms = [];
  for (const template of requiredTemplates) {
    const tid = template._id.toString();
    let response = await responsesCol.findOne({ userId, templateId: tid });
    if (!response) {
      // soft-create empty available response for required forms
      const now = new Date();
      const insert = {
        userId,
        templateId: tid,
        nameSnapshot: template.name,
        bodyTextSnapshot: template.bodyText,
        patientName: '',
        patientDOB: '',
        consentDate: '',
        signature: null,
        complete: false,
        available: true,
        createdAt: now,
        updatedAt: now,
      };
      await responsesCol.updateOne(
        { userId, templateId: tid },
        { $setOnInsert: insert },
        { upsert: true }
      );
      response = await responsesCol.findOne({ userId, templateId: tid });
    }
    forms.push(toResponseView(response, template));
  }

  for (const template of assignedTemplates) {
    const tid = template._id.toString();
    // skip if already added via requiredForAll (shouldn't happen)
    if (forms.some((f) => f.templateId === tid)) continue;
    const response = responseByTemplateId.get(tid);
    if (response && response.available) {
      forms.push(toResponseView(response, template));
    }
  }

  return forms;
}

export async function listTemplates({ includeInactive = true, customOnly = false } = {}) {
  const col = await getConsentTemplatesCollection();
  const filter = includeInactive ? {} : { active: true };
  if (customOnly) {
    filter.systemKey = { $exists: false };
  }
  const docs = await col.find(filter).sort({ updatedAt: -1 }).toArray();
  return docs.map(toTemplateView);
}

/**
 * Admin list: built-in system forms (with optional Mongo overrides) + custom templates.
 */
export async function listTemplatesForAdmin({ includeInactive = true } = {}) {
  const col = await getConsentTemplatesCollection();
  const docs = await col.find({}).sort({ updatedAt: -1 }).toArray();
  const overrideByKey = new Map();
  const custom = [];
  for (const doc of docs) {
    if (doc.systemKey) {
      overrideByKey.set(doc.systemKey, doc);
    } else if (includeInactive || doc.active !== false) {
      custom.push(toTemplateView(doc));
    }
  }

  const system = BUILT_IN_CONSENT_FORMS.map((def) => {
    const override = overrideByKey.get(def.id) || null;
    if (!includeInactive && override && override.active === false) {
      return null;
    }
    return builtInToTemplateView(def, override);
  }).filter(Boolean);

  return [...system, ...custom];
}

/**
 * Merged built-in form definitions for patient UI (defaults + admin overrides).
 */
export async function getBuiltInFormsWithOverrides() {
  const col = await getConsentTemplatesCollection();
  const overrides = await col
    .find({ systemKey: { $exists: true, $ne: null } })
    .toArray();
  const overrideByKey = new Map(overrides.map((d) => [d.systemKey, d]));

  return BUILT_IN_CONSENT_FORMS.map((def) => {
    const override = overrideByKey.get(def.id);
    if (override && override.active === false) {
      return {
        ...def,
        title: override.name || def.title,
        description: override.description || def.description,
        content: override.bodyText || def.content,
        active: false,
      };
    }
    if (override) {
      return {
        ...def,
        title: override.name || def.title,
        description: override.description || def.description,
        content: override.bodyText || def.content,
        active: true,
      };
    }
    return { ...def, active: true };
  });
}

/**
 * Create or update a built-in form override by systemKey.
 */
export async function upsertSystemTemplate(systemKey, updates, { updatedBy } = {}) {
  const def = getBuiltInConsentForm(systemKey);
  if (!def) {
    throw new Error('Unknown system consent form');
  }
  const col = await getConsentTemplatesCollection();
  const now = new Date();
  const $set = {
    systemKey,
    updatedAt: now,
    requiredForAll: false, // never drive custom patient tabs
  };
  if (typeof updates.name === 'string') $set.name = updates.name.trim();
  if (typeof updates.bodyText === 'string') $set.bodyText = updates.bodyText;
  if (typeof updates.description === 'string') $set.description = updates.description;
  if (typeof updates.active === 'boolean') $set.active = updates.active;
  if (updatedBy) $set.updatedBy = updatedBy;

  const $setOnInsert = {
    createdAt: now,
    createdBy: updatedBy || null,
  };
  if (!('name' in $set)) $setOnInsert.name = def.title;
  if (!('bodyText' in $set)) $setOnInsert.bodyText = def.content;
  if (!('description' in $set)) $setOnInsert.description = def.description || '';
  if (!('active' in $set)) $setOnInsert.active = true;

  await col.updateOne(
    { systemKey },
    { $set, $setOnInsert },
    { upsert: true }
  );

  return col.findOne({ systemKey });
}

export async function getTemplateById(id) {
  const col = await getConsentTemplatesCollection();
  let objectId;
  try {
    objectId = new ObjectId(id);
  } catch {
    return null;
  }
  return col.findOne({ _id: objectId });
}

export async function createTemplate({ name, bodyText, description, requiredForAll, createdBy }) {
  const col = await getConsentTemplatesCollection();
  const now = new Date();
  const doc = {
    name: (name || '').trim(),
    bodyText: bodyText || '',
    description: (description || '').trim(),
    active: true,
    requiredForAll: Boolean(requiredForAll),
    createdBy: createdBy || null,
    createdAt: now,
    updatedAt: now,
  };
  const result = await col.insertOne(doc);
  return { ...doc, _id: result.insertedId };
}

export async function updateTemplate(id, updates) {
  const col = await getConsentTemplatesCollection();
  let objectId;
  try {
    objectId = new ObjectId(id);
  } catch {
    return null;
  }
  const existing = await col.findOne({ _id: objectId });
  if (!existing) return null;

  // System overrides: keep requiredForAll false so they don't appear as custom tabs
  const $set = { updatedAt: new Date() };
  if (typeof updates.name === 'string') $set.name = updates.name.trim();
  if (typeof updates.bodyText === 'string') $set.bodyText = updates.bodyText;
  if (typeof updates.description === 'string') $set.description = updates.description;
  if (typeof updates.active === 'boolean') $set.active = updates.active;
  if (typeof updates.requiredForAll === 'boolean' && !existing.systemKey) {
    $set.requiredForAll = updates.requiredForAll;
  }

  await col.updateOne({ _id: objectId }, { $set });
  return col.findOne({ _id: objectId });
}

export async function deleteTemplate(id) {
  const col = await getConsentTemplatesCollection();
  let objectId;
  try {
    objectId = new ObjectId(id);
  } catch {
    return false;
  }
  const existing = await col.findOne({ _id: objectId });
  if (!existing) return false;
  if (existing.systemKey) {
    throw new Error('System consent forms cannot be deleted');
  }
  const result = await col.deleteOne({ _id: objectId });
  return result.deletedCount > 0;
}

/**
 * Admin: list assignable (non-requiredForAll) templates + this user's response status.
 */
export async function listCustomFormsForAdminUser(userId) {
  const templatesCol = await getConsentTemplatesCollection();
  const responsesCol = await getConsentResponsesCollection();

  const templates = await templatesCol
    .find({ active: true, requiredForAll: { $ne: true }, systemKey: { $exists: false } })
    .sort({ name: 1 })
    .toArray();

  const responses = await responsesCol.find({ userId }).toArray();
  const responseByTemplate = new Map(responses.map((r) => [String(r.templateId), r]));

  return templates.map((template) => {
    const tid = template._id.toString();
    const response = responseByTemplate.get(tid);
    return {
      templateId: tid,
      name: template.name,
      bodyText: template.bodyText,
      requiredForAll: false,
      available: Boolean(response?.available),
      complete: Boolean(response?.complete),
      response: response ? toResponseView(response, template) : null,
    };
  });
}

/**
 * Enable/disable or unlock a custom form for a user (assignable templates).
 */
export async function setCustomFormAvailability(userId, templateId, { available, complete } = {}) {
  const template = await getTemplateById(templateId);
  if (!template || !template.active || template.requiredForAll || template.systemKey) {
    throw new Error('Template not found or not assignable');
  }

  const responsesCol = await getConsentResponsesCollection();
  const now = new Date();
  const existing = await responsesCol.findOne({ userId, templateId: String(templateId) });

  const $set = {
    updatedAt: now,
    nameSnapshot: existing?.nameSnapshot || template.name,
    bodyTextSnapshot: existing?.bodyTextSnapshot || template.bodyText,
  };
  if (typeof available === 'boolean') $set.available = available;
  if (typeof complete === 'boolean') $set.complete = complete;

  await responsesCol.updateOne(
    { userId, templateId: String(templateId) },
    {
      $set,
      $setOnInsert: {
        userId,
        templateId: String(templateId),
        patientName: '',
        patientDOB: '',
        consentDate: '',
        signature: null,
        createdAt: now,
        ...(typeof available !== 'boolean' ? { available: false } : {}),
        ...(typeof complete !== 'boolean' ? { complete: false } : {}),
      },
    },
    { upsert: true }
  );

  const doc = await responsesCol.findOne({ userId, templateId: String(templateId) });
  return toResponseView(doc, template);
}

export async function saveCustomConsentResponse(userId, templateId, data) {
  const template = await getTemplateById(templateId);
  if (!template || !template.active || template.systemKey) {
    throw new Error('Consent template not found or inactive');
  }

  const responsesCol = await getConsentResponsesCollection();
  const tid = String(templateId);
  const existing = await responsesCol.findOne({ userId, templateId: tid });

  // Per-user assigned forms must be available; requiredForAll is always available
  if (!template.requiredForAll && existing && existing.available === false) {
    throw new Error('This consent form is not available for your account');
  }
  if (!template.requiredForAll && !existing) {
    throw new Error('This consent form is not assigned to your account');
  }
  if (existing?.complete) {
    throw new Error('This consent form is already completed and locked');
  }

  const now = new Date();
  const $set = {
    patientName: data.patientName || '',
    patientDOB: data.patientDOB || '',
    consentDate: data.consentDate || '',
    signature: data.signature || null,
    complete: data.complete === true,
    available: true,
    nameSnapshot: existing?.nameSnapshot || template.name,
    bodyTextSnapshot: existing?.bodyTextSnapshot || template.bodyText,
    updatedAt: now,
  };

  await responsesCol.updateOne(
    { userId, templateId: tid },
    {
      $set,
      $setOnInsert: {
        userId,
        templateId: tid,
        createdAt: now,
      },
    },
    { upsert: true }
  );

  const doc = await responsesCol.findOne({ userId, templateId: tid });
  return toResponseView(doc, template);
}
