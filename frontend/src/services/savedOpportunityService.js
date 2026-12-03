/**
 * @file savedOpportunityService.js
 * @description Frontend API client for saved opportunities and application tracking.
 */

import api from './api.js';

export const APPLICATION_STATUSES = [
  'Saved',
  'Planning to Apply',
  'Applied',
  'Interview',
  'Accepted',
  'Rejected',
  'Withdrawn',
];

export async function fetchTrackedOpportunities(status = 'All') {
  const params = {};
  if (status && status !== 'All') {
    params.status = status;
  }
  const response = await api.get('/saved-opportunities', { params });
  return Array.isArray(response.data?.data) ? response.data.data : [];
}

export async function saveOpportunityForStudent(opportunityId, opportunity = {}) {
  const response = await api.post('/saved-opportunities', {
    opportunityId,
    opportunitySnapshot: {
      title: opportunity.title || opportunity.name || 'Untitled Opportunity',
      organizationName:
        opportunity.organizationName ||
        opportunity.organization ||
        opportunity.orgName ||
        'Organization',
      type: opportunity.type || opportunity.category || opportunity.opportunityType || 'Opportunity',
      location: opportunity.location || (opportunity.isRemote ? 'Remote' : 'Not specified'),
      deadline: opportunity.deadline || opportunity.applicationDeadline || null,
    },
  });
  return response.data?.data;
}

export async function updateTrackedApplicationStatus(opportunityId, status, notes) {
  const payload = { status };
  if (typeof notes === 'string') {
    payload.notes = notes;
  }
  const response = await api.patch(
    `/saved-opportunities/${encodeURIComponent(opportunityId)}/status`,
    payload
  );
  return response.data?.data;
}

export async function unsaveOpportunityForStudent(opportunityId) {
  const response = await api.delete(
    `/saved-opportunities/${encodeURIComponent(opportunityId)}`
  );
  return response.data?.data;
}