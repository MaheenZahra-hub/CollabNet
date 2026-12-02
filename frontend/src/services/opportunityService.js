/**
 * @file opportunityService.js
 * @description Frontend API client for verified opportunities.
 */

import api from "./api.js";

export async function fetchVerifiedOpportunities({
  category = "all",
  includeExpired = false,
  q = "",
  remote = "",
  deadlineBefore = "",
  sort = "",
} = {}) {
  const params = {};
  if (category && category !== "all") params.category = category;
  if (includeExpired) params.includeExpired = "true";
  if (q && String(q).trim()) params.q = String(q).trim();
  if (remote === true || remote === "true") params.remote = "true";
  if (remote === false || remote === "false") params.remote = "false";
  if (deadlineBefore) params.deadlineBefore = deadlineBefore;
  if (sort) params.sort = sort;

  const response = await api.get("/opportunities", { params });
  return Array.isArray(response.data?.data) ? response.data.data : [];
}

export async function fetchOpportunityById(opportunityId) {
  if (!opportunityId) return null;

  try {
    const response = await api.get(`/opportunities/${encodeURIComponent(opportunityId)}`);
    if (response.data?.data) {
      return response.data.data;
    }
  } catch (err) {
    // Fallback to list lookup if backend route isn't available or item is in feed cache
    if (err?.response?.status && err.response.status !== 404) {
      throw err;
    }
  }

  const allItems = await fetchVerifiedOpportunities({ includeExpired: true });
  return allItems.find((item) => String(item?.id) === String(opportunityId)) || null;
}

export async function createOpportunityRecord(payload) {
  const response = await api.post("/opportunities", payload);
  return response.data?.data;
}

export async function updateOpportunityRecord(id, updates) {
  const response = await api.patch(`/opportunities/${id}`, updates);
  return response.data?.data;
}