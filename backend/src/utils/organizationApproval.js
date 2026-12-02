const nonApprovedStatuses = new Set(['pending', 'rejected', 'needs_changes', 'suspended']);
const approvedStatuses = new Set(['approved', 'verified']);

const normalizeStatus = (value) => (
  typeof value === 'string'
    ? value.trim().toLowerCase().replace(/[\s-]+/g, '_')
    : ''
);

export function isOrganizationApproved(application, profile, accountDisabled = false) {
  if (accountDisabled) return false;

  const applicationStatus = normalizeStatus(application?.status);
  const profileVerificationStatus = normalizeStatus(profile?.verificationStatus);
  const profileStatus = normalizeStatus(profile?.status);
  const statuses = [applicationStatus, profileVerificationStatus, profileStatus];

  if (statuses.some((status) => nonApprovedStatuses.has(status))) return false;

  return applicationStatus === 'approved'
    || (!application && [profileVerificationStatus, profileStatus].some(
      (status) => approvedStatuses.has(status),
    ));
}
