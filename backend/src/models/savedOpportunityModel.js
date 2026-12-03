/**
 * @file savedOpportunityModel.js
 * @description Validation and normalization helpers for saved opportunities and application tracking.
 */

export const TRACKING_STATUSES = Object.freeze([
  'Saved',
  'Planning to Apply',
  'Applied',
  'Interview',
  'Accepted',
  'Rejected',
  'Withdrawn',
]);

export function isValidTrackingStatus(status) {
  return typeof status === 'string' && TRACKING_STATUSES.includes(status);
}

export function buildTrackedDocId(studentUid, opportunityId) {
  return `${studentUid}_${opportunityId}`;
}

export function buildOpportunitySnapshot(raw = {}) {
  return {
    title: raw.title || raw.name || 'Untitled Opportunity',
    organizationName:
      raw.organizationName ||
      raw.organization ||
      raw.orgName ||
      'Organization',
    type: raw.type || raw.category || raw.opportunityType || 'Opportunity',
    location: raw.location || (raw.isRemote ? 'Remote' : 'Not specified'),
    deadline: raw.deadline || raw.applicationDeadline || null,
  };
}