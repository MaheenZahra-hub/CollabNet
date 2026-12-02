import api from './api.js';

export async function getPendingOrganizationApplications() {
  const response = await api.get('/organizations/applications');
  return response.data;
}

export async function approveOrganizationApplication(uid) {
  const response = await api.post(`/organizations/applications/${encodeURIComponent(uid)}/approve`);
  return response.data;
}

export async function getRegisteredUsers() {
  const response = await api.get('/organizations/admin/users');
  return response.data;
}

export async function getAdminOverview() {
  const response = await api.get('/admin/overview');
  return response.data;
}

export async function getAdminOrganizations(params = {}) {
  const response = await api.get('/admin/organizations', { params });
  return response.data;
}

export async function getAdminOrganization(uid) {
  const response = await api.get(`/admin/organizations/${encodeURIComponent(uid)}`);
  return response.data;
}

export async function updateOrganizationStatus(uid, action, reason) {
  const response = await api.post(`/admin/organizations/${encodeURIComponent(uid)}/status`, { action, reason });
  return response.data;
}

export async function getAdminUsers(params = {}) {
  const response = await api.get('/admin/users', { params });
  return response.data;
}

export async function getAdminUser(uid) {
  const response = await api.get(`/admin/users/${encodeURIComponent(uid)}`);
  return response.data;
}

export async function updateUserAccount(uid, action, reason) {
  const response = await api.post(`/admin/users/${encodeURIComponent(uid)}/account`, { action, reason });
  return response.data;
}

export async function changeUserRole(uid, role, reason) {
  const response = await api.post(`/admin/users/${encodeURIComponent(uid)}/role`, { role, reason });
  return response.data;
}

export async function getAuditLogs(params = {}) {
  const response = await api.get('/admin/audit', { params });
  return response.data;
}
