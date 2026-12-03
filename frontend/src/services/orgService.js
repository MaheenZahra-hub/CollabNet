import api from './api';

let organizationProfileRequest;

const request = async (operation) => {
  try {
    const response = await operation();
    return response.data;
  } catch (error) {
    if (!error.response) {
      throw error;
    }

    const apiError = new Error(
      error.response.data?.error || error.response.data?.message || 'Request failed'
    );
    apiError.status = error.response.status;
    apiError.code = error.response.data?.code;
    apiError.validationErrors = error.response.data?.validationErrors || [];
    throw apiError;
  }
};

export function getOrganizationProfile() {
  if (!organizationProfileRequest) {
    organizationProfileRequest = request(() => api.get('/organizations/profile'))
      .finally(() => {
        organizationProfileRequest = undefined;
      });
  }

  return organizationProfileRequest;
}

export function saveOrganizationProfile(profileData) {
  return request(() => api.post('/organizations/profile', profileData));
}

export function registerOrganizationAccount(accountData) {
  return request(() => api.post('/organizations/register', accountData));
}

export function submitOrganizationApplication(profileData) {
  return request(() => api.post('/organizations/applications', profileData));
}

export function getMyOrganizationApplication() {
  return request(() => api.get('/organizations/applications/me'));
}

export function getOrganizationEvents() {
  return request(() => api.get('/organizations/events'));
}

export function createOrganizationEvent(eventData) {
  return request(() => api.post('/organizations/events', eventData));
}

export function updateOrganizationEvent(eventId, eventData) {
  return request(() => api.put(`/organizations/events/${eventId}`, eventData));
}

export function deleteOrganizationEvent(eventId) {
  return request(() => api.delete(`/organizations/events/${eventId}`));
}
