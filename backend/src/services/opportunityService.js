/**
 * @file opportunityService.js
 * @description Business logic for validating, ingesting, updating, and querying opportunities in Firestore.
 */

import { db } from "../config/firebaseAdmin.js";
import {
  OPPORTUNITY_CATEGORIES,
  APPROVED_SOURCE_TYPES,
  VERIFICATION_STATUSES,
  PUBLICATION_STATUSES,
  isValidHttpsUrl,
  isOpportunityExpired,
  buildOpportunityDedupeKey,
  canEditOpportunity,
} from "../models/opportunityModel.js";

const COLLECTION_NAME = "opportunities";

function createHttpError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

// Reject any attempt to ingest AI-generated items as real platform opportunities.
function hasDisallowedAiSource(source) {
  const rawType = String(source?.sourceType || "")
    .trim()
    .toLowerCase();
  const rawName = String(source?.sourceName || "")
    .trim()
    .toLowerCase();

  return (
    rawType.includes("ai") ||
    rawType.includes("gemini") ||
    rawType.includes("llm") ||
    rawName === "ai" ||
    rawName === "gemini"
  );
}

export function validateOpportunityPayload(
  payload = {},
  { isUpdate = false } = {},
) {
  const errors = [];

  if (!isUpdate || payload.title !== undefined) {
    if (!payload.title || !String(payload.title).trim()) {
      errors.push("Title is required.");
    }
  }

  const orgValue =
    payload.organization !== undefined
      ? payload.organization
      : payload.organizationName !== undefined
        ? payload.organizationName
        : payload.orgName;

  if (!isUpdate || orgValue !== undefined) {
    if (!orgValue || !String(orgValue).trim()) {
      errors.push("Organization or provider is required.");
    }
  }

  const categoryValue =
    payload.category !== undefined ? payload.category : payload.opportunityType;

  if (!isUpdate || categoryValue !== undefined) {
    const normalizedCategory = String(categoryValue || "")
      .trim()
      .toLowerCase();

    if (!OPPORTUNITY_CATEGORIES.includes(normalizedCategory)) {
      errors.push(
        `Invalid opportunity category. Allowed values: ${OPPORTUNITY_CATEGORIES.join(", ")}.`,
      );
    }
  }

  if (!isUpdate || payload.description !== undefined) {
    if (!payload.description || !String(payload.description).trim()) {
      errors.push("Description is required.");
    }
  }

  if (!isUpdate || payload.applicationUrl !== undefined) {
    if (!isValidHttpsUrl(payload.applicationUrl)) {
      errors.push(
        "External application link (applicationUrl) must be a valid https:// URL.",
      );
    }
  }

  if (!isUpdate || payload.source !== undefined) {
    if (!payload.source || typeof payload.source !== "object") {
      errors.push("Source metadata object is required.");
    } else if (hasDisallowedAiSource(payload.source)) {
      errors.push(
        "AI-generated content cannot be stored as a real platform opportunity.",
      );
    } else {
      if (!APPROVED_SOURCE_TYPES.includes(payload.source.sourceType)) {
        errors.push(
          `Source type must be one of: ${APPROVED_SOURCE_TYPES.join(", ")}.`,
        );
      }

      if (
        !payload.source.sourceName ||
        !String(payload.source.sourceName).trim()
      ) {
        errors.push("Source name is required.");
      }

      if (
        payload.source.sourceUrl !== undefined &&
        payload.source.sourceUrl !== null &&
        payload.source.sourceUrl !== "" &&
        !isValidHttpsUrl(payload.source.sourceUrl)
      ) {
        errors.push("Source URL must be a valid https:// URL when provided.");
      }
    }
  }

  if (
    payload.deadline !== undefined &&
    payload.deadline !== null &&
    payload.deadline !== ""
  ) {
    if (Number.isNaN(Date.parse(payload.deadline))) {
      errors.push("Deadline must be a valid date string or null.");
    }
  }

  if (
    payload.verificationStatus !== undefined &&
    !VERIFICATION_STATUSES.includes(payload.verificationStatus)
  ) {
    errors.push(
      `Invalid verificationStatus. Allowed: ${VERIFICATION_STATUSES.join(", ")}.`,
    );
  }

  if (
    payload.publicationStatus !== undefined &&
    !PUBLICATION_STATUSES.includes(payload.publicationStatus)
  ) {
    errors.push(
      `Invalid publicationStatus. Allowed: ${PUBLICATION_STATUSES.join(", ")}.`,
    );
  }

  return errors;
}

function normalizeSkills(raw) {
  if (!Array.isArray(raw)) return [];

  return [
    ...new Set(raw.map((item) => String(item || "").trim()).filter(Boolean)),
  ];
}

function formatOpportunityDoc(docSnap) {
  const data = docSnap.data() || {};
  const expired = isOpportunityExpired(data.deadline);
  const isVerified = data.verificationStatus === "verified";
  const isPublished = data.publicationStatus === "published";

  return {
    id: docSnap.id,
    title: data.title,
    organization: data.organization,
    orgName: data.organization,
    organizationId: data.organizationId || null,
    category: data.category,
    opportunityType: data.category,
    description: data.description,
    eligibility: data.eligibility || "",
    skills: Array.isArray(data.skills) ? data.skills : [],
    requiredSkills: Array.isArray(data.skills) ? data.skills : [],
    location: data.location || "Remote / Campus",
    isRemote: Boolean(data.isRemote),
    deadline: data.deadline || null,
    applicationUrl: data.applicationUrl,
    source: data.source,
    verificationStatus: data.verificationStatus || "pending",
    publicationStatus: data.publicationStatus || "draft",
    isVerified,
    isPublished,
    isExpired: expired,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export async function createOpportunity(payload, actor = {}) {
  const errors = validateOpportunityPayload(payload, { isUpdate: false });

  if (errors.length > 0) {
    throw createHttpError(errors.join(" "), 400);
  }

  const organization = String(
    payload.organization || payload.organizationName || payload.orgName || "",
  ).trim();

  const category = String(payload.category || payload.opportunityType || "")
    .trim()
    .toLowerCase();

  const applicationUrl = String(payload.applicationUrl).trim();

  const dedupeKey = buildOpportunityDedupeKey({
    title: payload.title,
    organization,
    applicationUrl,
  });

  const duplicateSnap = await db
    .collection(COLLECTION_NAME)
    .where("dedupeKey", "==", dedupeKey)
    .limit(1)
    .get();

  if (!duplicateSnap.empty) {
    throw createHttpError(
      "Duplicate opportunity detected for this title, organization, and application link.",
      409,
    );
  }

  const nowIso = new Date().toISOString();
  const actorRole = actor?.role;
  const canVerify = actorRole === "admin";

  const verificationStatus =
    canVerify && payload.verificationStatus === "verified"
      ? "verified"
      : "pending";

  const publicationStatus =
    verificationStatus === "verified" &&
    payload.publicationStatus === "published"
      ? "published"
      : "draft";

  const skills = normalizeSkills(
    payload.skills !== undefined ? payload.skills : payload.requiredSkills,
  );

  const docRecord = {
    title: String(payload.title).trim(),
    organization,

    // Organizations always own records under their authenticated UID.
    // Admins may provide an organizationId when creating on another organization's behalf.
    organizationId:
      actorRole === "organization"
        ? actor.uid
        : payload.organizationId || actor?.uid || null,

    category,
    description: String(payload.description).trim(),

    eligibility:
      typeof payload.eligibility === "string"
        ? payload.eligibility.trim()
        : Array.isArray(payload.eligibility)
          ? payload.eligibility
              .map((e) => String(e).trim())
              .filter(Boolean)
              .join(", ")
          : "",

    skills,
    location: payload.location
      ? String(payload.location).trim()
      : "Remote / Campus",

    isRemote: Boolean(payload.isRemote),

    deadline:
      payload.deadline && String(payload.deadline).trim()
        ? new Date(payload.deadline).toISOString()
        : null,

    applicationUrl,

    source: {
      sourceType: payload.source.sourceType,
      sourceName: String(payload.source.sourceName).trim(),
      sourceUrl: payload.source.sourceUrl
        ? String(payload.source.sourceUrl).trim()
        : null,
      importedBy: payload.source.importedBy || actor?.uid || "system",
      importedAt: nowIso,
    },

    verificationStatus,
    publicationStatus,
    dedupeKey,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const docRef = await db.collection(COLLECTION_NAME).add(docRecord);
  const savedSnap = await docRef.get();

  return formatOpportunityDoc(savedSnap);
}

export async function updateOpportunity(
  opportunityId,
  updates = {},
  actor = {},
) {
  if (!opportunityId || !String(opportunityId).trim()) {
    throw createHttpError("Opportunity ID is required.", 400);
  }

  const errors = validateOpportunityPayload(updates, { isUpdate: true });

  if (errors.length > 0) {
    throw createHttpError(errors.join(" "), 400);
  }

  const docRef = db.collection(COLLECTION_NAME).doc(opportunityId);
  const existingSnap = await docRef.get();

  if (!existingSnap.exists) {
    throw createHttpError("Opportunity not found.", 404);
  }

  const current = existingSnap.data();

  // Use the shared authorization helper for opportunity ownership checks.
  if (!canEditOpportunity(actor, current)) {
    throw createHttpError(
      actor?.role === "organization"
        ? "Forbidden: you can only edit opportunities owned by your organization."
        : "Forbidden: insufficient permissions.",
      403,
    );
  }

  const nextPatch = {};

  if (updates.title !== undefined) {
    nextPatch.title = String(updates.title).trim();
  }

  const incomingOrg =
    updates.organization !== undefined
      ? updates.organization
      : updates.organizationName !== undefined
        ? updates.organizationName
        : updates.orgName;

  if (incomingOrg !== undefined) {
    nextPatch.organization = String(incomingOrg).trim();
  }

  const incomingCategory =
    updates.category !== undefined ? updates.category : updates.opportunityType;

  if (incomingCategory !== undefined) {
    nextPatch.category = String(incomingCategory).trim().toLowerCase();
  }

  if (updates.description !== undefined) {
    nextPatch.description = String(updates.description).trim();
  }

  if (updates.eligibility !== undefined) {
    nextPatch.eligibility =
      typeof updates.eligibility === "string"
        ? updates.eligibility.trim()
        : Array.isArray(updates.eligibility)
          ? updates.eligibility
              .map((e) => String(e).trim())
              .filter(Boolean)
              .join(", ")
          : "";
  }

  const incomingSkills =
    updates.skills !== undefined ? updates.skills : updates.requiredSkills;

  if (incomingSkills !== undefined) {
    nextPatch.skills = normalizeSkills(incomingSkills);
  }

  if (updates.location !== undefined) {
    nextPatch.location = String(updates.location).trim() || "Remote / Campus";
  }

  if (updates.isRemote !== undefined) {
    nextPatch.isRemote = Boolean(updates.isRemote);
  }

  if (updates.deadline !== undefined) {
    nextPatch.deadline =
      updates.deadline && String(updates.deadline).trim()
        ? new Date(updates.deadline).toISOString()
        : null;
  }

  if (updates.applicationUrl !== undefined) {
    nextPatch.applicationUrl = String(updates.applicationUrl).trim();
  }

  if (updates.source !== undefined) {
    nextPatch.source = {
      ...current.source,
      sourceType: updates.source.sourceType,
      sourceName: String(updates.source.sourceName).trim(),
      sourceUrl: updates.source.sourceUrl
        ? String(updates.source.sourceUrl).trim()
        : null,
    };
  }

  // Only administrators can change verification or publication status.
  if (
    updates.verificationStatus !== undefined ||
    updates.publicationStatus !== undefined
  ) {
    if (actor?.role !== "admin") {
      throw createHttpError(
        "Forbidden: only administrators can update verification or publication status.",
        403,
      );
    }

    const nextVerification =
      updates.verificationStatus !== undefined
        ? updates.verificationStatus
        : current.verificationStatus;

    const nextPublication =
      updates.publicationStatus !== undefined
        ? updates.publicationStatus
        : current.publicationStatus;

    if (nextPublication === "published" && nextVerification !== "verified") {
      throw createHttpError(
        "Unverified opportunities cannot be published.",
        400,
      );
    }

    nextPatch.verificationStatus = nextVerification;
    nextPatch.publicationStatus = nextPublication;
  }

  // Recompute the dedupe key if identifying fields changed.
  const mergedForKey = {
    title: nextPatch.title ?? current.title,
    organization: nextPatch.organization ?? current.organization,
    applicationUrl: nextPatch.applicationUrl ?? current.applicationUrl,
  };

  const nextDedupeKey = buildOpportunityDedupeKey(mergedForKey);

  if (nextDedupeKey !== current.dedupeKey) {
    const dupSnap = await db
      .collection(COLLECTION_NAME)
      .where("dedupeKey", "==", nextDedupeKey)
      .limit(1)
      .get();

    const conflictDoc = dupSnap.docs.find((d) => d.id !== opportunityId);

    if (conflictDoc) {
      throw createHttpError(
        "Another opportunity already exists with this title, organization, and application link.",
        409,
      );
    }

    nextPatch.dedupeKey = nextDedupeKey;
  }

  nextPatch.updatedAt = new Date().toISOString();

  await docRef.update(nextPatch);

  const updatedSnap = await docRef.get();

  return formatOpportunityDoc(updatedSnap);
}

// Public/student feed: strictly returns verified, published records matching query filters.
export async function listVerifiedOpportunities({
  category,
  includeExpired = false,
  q = "",
  remote = "",
  deadlineBefore = "",
  sort = "",
} = {}) {
  const snapshot = await db
    .collection(COLLECTION_NAME)
    .where("verificationStatus", "==", "verified")
    .where("publicationStatus", "==", "published")
    .get();

  const results = [];
  const normalizedCategory = category
    ? String(category).trim().toLowerCase()
    : "";
  const queryText = q ? String(q).trim().toLowerCase() : "";
  const remoteFilter = remote ? String(remote).trim().toLowerCase() : "";

  const deadlineCutoffMs =
    deadlineBefore && !Number.isNaN(Date.parse(deadlineBefore))
      ? Date.parse(deadlineBefore)
      : null;

  snapshot.forEach((docSnap) => {
    const formatted = formatOpportunityDoc(docSnap);

    if (
      formatted.verificationStatus !== "verified" ||
      formatted.publicationStatus !== "published"
    ) {
      return;
    }

    if (!includeExpired && formatted.isExpired) {
      return;
    }

    if (
      normalizedCategory &&
      normalizedCategory !== "all" &&
      formatted.category !== normalizedCategory
    ) {
      return;
    }

    if (remoteFilter === "true" && !formatted.isRemote) {
      return;
    }

    if (remoteFilter === "false" && formatted.isRemote) {
      return;
    }

    if (deadlineCutoffMs !== null) {
      if (!formatted.deadline) return;

      const oppDeadlineMs = Date.parse(formatted.deadline);

      if (Number.isNaN(oppDeadlineMs) || oppDeadlineMs > deadlineCutoffMs) {
        return;
      }
    }

    if (queryText) {
      const haystack = [
        formatted.title,
        formatted.organization,
        formatted.description,
        formatted.eligibility,
        formatted.location,
        formatted.source?.sourceName,
        ...(Array.isArray(formatted.skills) ? formatted.skills : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(queryText)) {
        return;
      }
    }

    results.push(formatted);
  });

  if (sort === "title") {
    results.sort((a, b) =>
      String(a.title || "").localeCompare(String(b.title || "")),
    );
  } else if (sort === "deadline") {
    results.sort((a, b) => {
      const aTime = a.deadline
        ? Date.parse(a.deadline)
        : Number.POSITIVE_INFINITY;

      const bTime = b.deadline
        ? Date.parse(b.deadline)
        : Number.POSITIVE_INFINITY;

      return aTime - bTime;
    });
  } else if (sort === "newest") {
    results.sort((a, b) => {
      const aTime = a.createdAt ? Date.parse(a.createdAt) : 0;
      const bTime = b.createdAt ? Date.parse(b.createdAt) : 0;

      return bTime - aTime;
    });
  }

  return results;
}

// Public/student detail lookup: returns verified and published record.
export async function getVerifiedOpportunityById(opportunityId) {
  if (!opportunityId || !String(opportunityId).trim()) {
    throw createHttpError("Opportunity ID is required.", 400);
  }

  const docSnap = await db
    .collection(COLLECTION_NAME)
    .doc(String(opportunityId).trim())
    .get();

  if (!docSnap.exists) {
    return null;
  }

  const formatted = formatOpportunityDoc(docSnap);

  if (
    formatted.verificationStatus !== "verified" ||
    formatted.publicationStatus !== "published"
  ) {
    return null;
  }

  return formatted;
}
