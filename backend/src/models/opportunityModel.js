/**
 * @file opportunityModel.js
 * @description Schema constants, normalization, expiration, and deduplication helpers for opportunities.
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

// Only vetted/approved sources can enter real platform opportunities.
// AI-generated suggestions are intentionally excluded from this list.
export const APPROVED_SOURCE_TYPES = [
  "verified_org",
  "curated_feed",
  "admin_manual",
];

export const VERIFICATION_STATUSES = [
  "pending",
  "verified",
  "rejected",
];

export const PUBLICATION_STATUSES = [
  "draft",
  "published",
  "archived",
];

// Normalize text so casing or extra whitespace does not bypass duplicate checks
export function normalizeText(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

// Validate that external application and source links use HTTPS
export function isValidHttpsUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

// Compute expiration dynamically from an ISO deadline string or Date
export function isOpportunityExpired(deadline, nowMs = Date.now()) {
  if (!deadline) return false;
  const targetMs = Date.parse(deadline);
  if (Number.isNaN(targetMs)) return false;
  return targetMs < nowMs;
}

// Build a deterministic key from normalized title, organization, and application URL
export function buildOpportunityDedupeKey(record = {}) {
  const titleKey = normalizeText(record.title);
  const orgKey = normalizeText(record.organization || record.organizationName || record.orgName);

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