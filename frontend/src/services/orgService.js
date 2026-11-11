import api from './api';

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
    apiError.validationErrors = error.response.data?.validationErrors || [];
    throw apiError;
  }
};

export function getOrganizationProfile() {
  return request(() => api.get('/organizations/profile'));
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
