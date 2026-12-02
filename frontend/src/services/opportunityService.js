/**
 * @file opportunityService.js
 * @description Frontend API client for verified opportunities.
 */

import api from "./api.js";

export async function fetchVerifiedOpportunities({ category = "all", includeExpired = false } = {}) {
  const params = {};
  if (category && category !== "all") params.category = category;
  if (includeExpired) params.includeExpired = "true";

  const response = await api.get("/opportunities", { params });
  return Array.isArray(response.data?.data) ? response.data.data : [];
}

export async function createOpportunityRecord(payload) {
  const response = await api.post("/opportunities", payload);
  return response.data?.data;
}

export async function updateOpportunityRecord(id, updates) {
  const response = await api.patch(`/opportunities/${id}`, updates);
  return response.data?.data;
}