/**
 * @file opportunityModel.js
 * @description Schema constants, normalization, expiration, authorization, and deduplication helpers for opportunities.
 */

export const OPPORTUNITY_CATEGORIES = [
  "internship",
  "fellowship",
  "scholarship",
  "hackathon",
  "competition",
  "research",
  "project",
  "volunteer",
  "job",
];

export const APPROVED_SOURCE_TYPES = [
  "verified_org",
  "curated_feed",
  "admin_manual",
];

export const VERIFICATION_STATUSES = ["pending", "verified", "rejected"];

export const PUBLICATION_STATUSES = ["draft", "published", "archived"];

/**
 * Determines whether an authenticated actor can edit an opportunity.
 * Admins may edit any record. Organizations may edit only their own.
 */
export function canEditOpportunity(actor = {}, opportunity = {}) {
  if (actor?.role === "admin") {
    return true;
  }

  if (actor?.role !== "organization") {
    return false;
  }

  return Boolean(
    actor?.uid &&
    opportunity?.organizationId &&
    actor.uid === opportunity.organizationId,
  );
}

export function normalizeText(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function isValidHttpsUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;

  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isOpportunityExpired(deadline, nowMs = Date.now()) {
  if (!deadline) return false;

  const targetMs = Date.parse(deadline);

  if (Number.isNaN(targetMs)) return false;

  return targetMs < nowMs;
}

export function buildOpportunityDedupeKey(record = {}) {
  const titleKey = normalizeText(record.title);
  const orgKey = normalizeText(
    record.organization || record.organizationName || record.orgName,
  );

  let urlKey = "";

  try {
    const parsed = new URL(String(record.applicationUrl || "").trim());
    const cleanPath = parsed.pathname.replace(/\/+$/, "").toLowerCase();

    urlKey = `${parsed.hostname.toLowerCase()}${cleanPath}`;
  } catch {
    urlKey = normalizeText(record.applicationUrl);
  }

  return `${titleKey}::${orgKey}::${urlKey}`;
}
