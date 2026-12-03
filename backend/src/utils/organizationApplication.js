const normalizeStatus = (value) => (
  typeof value === 'string'
    ? value.trim().toLowerCase().replace(/[\s-]+/g, '_')
    : ''
);
const recoverableProfileStatuses = new Set([
  '',
  'draft',
  'pending',
  'needs_changes',
  'not_submitted',
]);

export function buildOrganizationApplicationView(application, profile) {
  const applicationProfile = application?.profile;
  const resolvedProfile = applicationProfile || profile || null;
  const resolvedStatus = normalizeStatus(
    application?.status || profile?.verificationStatus || profile?.status,
  );

  return {
    hasApplication: Boolean(application),
    status: resolvedStatus === 'verified'
      ? 'approved'
      : resolvedStatus || 'not_submitted',
    profile: resolvedProfile,
    changesRequestedReason:
      application?.changesRequestedReason || profile?.changesRequestedReason || null,
    decisionReason: application?.decisionReason || profile?.decisionReason || null,
  };
}

function getSubmissionBlockReason(application, profile, accountDisabled) {
  if (accountDisabled) return 'disabled_account';

  const profileStatuses = [
    normalizeStatus(profile?.verificationStatus),
    normalizeStatus(profile?.status),
  ];
  if (profileStatuses.some((status) => ['approved', 'verified'].includes(status))) {
    return 'approved_legacy_profile';
  }
  if (profileStatuses.some((status) => !recoverableProfileStatuses.has(status))) {
    return 'terminal_legacy_profile';
  }

  if (!application) return null;

  const applicationStatus = normalizeStatus(application.status);
  if (applicationStatus === 'pending') return 'pending_application';
  if (applicationStatus === 'needs_changes') return null;
  return 'processed_application';
}

export function canSubmitOrganizationApplication(
  application,
  profile = null,
  accountDisabled = false,
) {
  return getSubmissionBlockReason(application, profile, accountDisabled) === null;
}

export async function persistOrganizationApplication({
  db,
  uid,
  profile,
  serverTimestamp,
  accountDisabled = false,
}) {
  const applicationRef = db.collection('organizationApplications').doc(uid);
  const profileRef = db.collection('organizations').doc(uid);
  return db.runTransaction(async (transaction) => {
    const [existingApplication, existingProfile] = await Promise.all([
      transaction.get(applicationRef),
      transaction.get(profileRef),
    ]);
    const application = existingApplication.exists ? existingApplication.data() : null;
    const organizationProfile = existingProfile.exists ? existingProfile.data() : null;

    const blockReason = getSubmissionBlockReason(
      application,
      organizationProfile,
      accountDisabled,
    );
    if (blockReason) {
      return { submitted: false, created: false, reason: blockReason };
    }

    transaction.set(applicationRef, {
      uid,
      profile,
      status: 'pending',
      updatedAt: serverTimestamp,
      changesRequestedReason: null,
      decisionReason: null,
      ...(existingApplication.exists
        ? { lastResubmittedAt: serverTimestamp }
        : { submittedAt: serverTimestamp }),
    }, { merge: true });

    if (existingProfile.exists) {
      transaction.set(profileRef, {
        verificationStatus: 'pending',
        status: 'pending',
        updatedAt: serverTimestamp,
      }, { merge: true });
    }

    return { submitted: true, created: !existingApplication.exists };
  });
}
