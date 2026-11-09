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
