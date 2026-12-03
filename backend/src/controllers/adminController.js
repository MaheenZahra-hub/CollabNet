import { auth, db, admin } from '../config/firebaseAdmin.js';
import { hasRequestChangesReason } from '../utils/organizationActionValidation.js';

const USER_ROLES = ['student', 'organization', 'admin'];

const normalizeText = (value) => typeof value === 'string' ? value.trim() : '';
const normalizeOrganizationStatus = (value) => {
  const normalized = normalizeText(value).toLowerCase().replace(/[\s-]+/g, '_');
  if (!normalized) return '';
  if (normalized === 'verified') return 'approved';
  return ['pending', 'approved', 'rejected', 'needs_changes', 'suspended'].includes(normalized)
    ? normalized
    : 'pending';
};
const formatOrganizationStatus = (value) => {
  const normalized = normalizeOrganizationStatus(value);
  return ({ pending: 'Pending', approved: 'Approved', rejected: 'Rejected', needs_changes: 'Needs Changes', suspended: 'Suspended' })[normalized];
};
const buildDecisionHistoryEntry = (req, action, previousStatus, newStatus, reason = '') => ({
  action,
  status: newStatus,
  actingAdminUid: req.user.uid,
  actingAdminEmail: req.user.email || null,
  adminUid: req.user.uid,
  adminEmail: req.user.email || null,
  by: req.user.uid,
  timestamp: new Date().toISOString(),
  at: new Date().toISOString(),
  reason: normalizeText(reason) || null,
  previousStatus,
  newStatus,
});
const appendDecisionHistory = (history = [], entry) => {
  const entries = Array.isArray(history) ? history : [];
  if (!entry) return entries;
  const duplicate = entries.some((item) =>
    item?.action === entry.action
    && item?.newStatus === entry.newStatus
    && item?.reason === entry.reason
  );
  return duplicate ? entries : [...entries, entry];
};
const isTimestamp = (value) => value && typeof value.toDate === 'function';

const serialize = (value) => {
  if (isTimestamp(value)) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  return value;
};

const serializeDocument = (snapshot) => {
  const data = snapshot.data() || {};
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, serialize(value)]));
};

const getErrorCode = (error) => error?.code || '';

const audit = async (req, actionType, targetUid, targetType, previousState, newState, reason = '') => {
  await db.collection('adminAuditLogs').add({
    actionId: `${actionType}_${Date.now()}_${targetUid}`,
    actingAdminUid: req.user.uid,
    actingAdminEmail: req.user.email || null,
    actionType,
    targetUid,
    targetType,
    previousState: previousState ?? null,
    newState: newState ?? null,
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
    reason: normalizeText(reason) || null,
  });
};

const ensureAuthUser = async (uid) => {
  try {
    return await auth.getUser(uid);
  } catch (error) {
    if (getErrorCode(error) === 'auth/user-not-found') return null;
    throw error;
  }
};
const getAllAuthUsers = async () => {
  const users = [];
  let pageToken;

  do {
    const result = await auth.listUsers(1000, pageToken);
    users.push(...result.users);
    pageToken = result.pageToken;
  } while (pageToken);

  return users;
};

const countBySnapshot = (snapshot) => snapshot?.size || snapshot?.docs?.length || 0;

export const getDashboardOverview = async (req, res) => {
  try {
   const [students, organizations, applications, authUsers] = await Promise.all([
  db.collection('students').get(),
  db.collection('organizations').get(),
  db.collection('organizationApplications').get(),
  getAllAuthUsers(),
]);
    const applicationDocs = applications.docs.map((doc) => doc.data());
    const pending = applicationDocs.filter((item) => normalizeOrganizationStatus(item.status) === 'pending').length;
    const approvedApplications = applicationDocs.filter((item) => normalizeOrganizationStatus(item.status) === 'approved').length;
    const totalAuthUsers = new Set([
      ...students.docs.map((doc) => doc.id),
      ...organizations.docs.map((doc) => doc.id),
      ...authUsers.map((user) => user.uid),
    ]).size;
    const disabledAccounts = authUsers.filter((user) => user.disabled).length;
    const approvedOrganizations = organizations.docs.filter((doc) =>
      normalizeOrganizationStatus(doc.data().verificationStatus || doc.data().status) === 'approved'
    ).length;

    return res.status(200).json({
      success: true,
      data: {
        totalRegisteredUsers: totalAuthUsers,
        totalOrganizations: countBySnapshot(organizations),
        pendingVerifications: pending,
        approvedOrganizations: approvedOrganizations || approvedApplications,
        disabledAccounts,
      },
    });
  } catch (error) {
    console.error('Error loading admin overview:', error);
    return res.status(500).json({ success: false, error: 'Unable to load dashboard metrics.' });
  }
};

export const listOrganizations = async (req, res) => {
  try {
    const search = normalizeText(req.query.search).toLowerCase();
    const university = normalizeText(req.query.university).toLowerCase();
    const category = normalizeText(req.query.category).toLowerCase();
    const status = normalizeOrganizationStatus(req.query.status);

    const snapshot = await db.collection('organizations').get();
    const data = await Promise.all(snapshot.docs.map(async (doc) => {
      const profile = serializeDocument(doc);
      const applicationSnapshot = await db.collection('organizationApplications').doc(doc.id).get();
      const application = applicationSnapshot.exists ? serializeDocument(applicationSnapshot) : null;
      const authUser = await ensureAuthUser(doc.id).catch(() => null);
      const resolvedStatus = normalizeOrganizationStatus(application?.status || profile.verificationStatus || profile.status);
      return {
        uid: doc.id,
        ...profile,
        application,
        verificationStatus: resolvedStatus,
        verificationStatusLabel: formatOrganizationStatus(resolvedStatus),
        accountDisabled: Boolean(authUser?.disabled),
      };
    }));

    const filtered = data.filter((item) => {
      const haystack = `${item.organizationName || ''} ${item.contactEmail || ''} ${item.uid}`.toLowerCase();
      return (!search || haystack.includes(search))
        && (!university || String(item.university || '').toLowerCase().includes(university))
        && (!category || String(item.category || '').toLowerCase().includes(category))
        && (!status || item.verificationStatus === status);
    });

    const filterOptions = {
      universities: [...new Set(data.map((item) => normalizeText(item.university)).filter(Boolean))].sort(),
      categories: [...new Set(data.map((item) => normalizeText(item.category)).filter(Boolean))].sort(),
    };

    return res.status(200).json({ success: true, data: filtered, filterOptions });
  } catch (error) {
    console.error('Error listing organizations:', error);
    return res.status(500).json({ success: false, error: 'Unable to load organizations.' });
  }
};

export const getOrganizationDetails = async (req, res) => {
  const { uid } = req.params;
  if (!normalizeText(uid)) return res.status(400).json({ success: false, error: 'A valid organization UID is required.' });

  try {
    const profileSnapshot = await db.collection('organizations').doc(uid).get();
    const applicationSnapshot = await db.collection('organizationApplications').doc(uid).get();
    if (!profileSnapshot.exists && !applicationSnapshot.exists) {
      return res.status(404).json({ success: false, error: 'Organization not found.' });
    }

    const profile = profileSnapshot.exists ? serializeDocument(profileSnapshot) : null;
    const application = applicationSnapshot.exists ? serializeDocument(applicationSnapshot) : null;
    const authUser = await ensureAuthUser(uid);
    const status = normalizeOrganizationStatus(application?.status || profile?.verificationStatus || profile?.status);
    const history = appendDecisionHistory(
      application?.decisionHistory || application?.history || profile?.decisionHistory || profile?.history || [],
      null
    );

    return res.status(200).json({
      success: true,
      data: {
        uid,
        profile,
        application,
        applicationHistory: history,
        verificationStatus: status,
        verificationStatusLabel: formatOrganizationStatus(status),
        accountDisabled: Boolean(authUser?.disabled),
        authUserExists: Boolean(authUser),
      },
    });
  } catch (error) {
    console.error('Error loading organization details:', error);
    return res.status(500).json({ success: false, error: 'Unable to load organization details.' });
  }
};

export const updateOrganizationStatus = async (req, res) => {
  const { uid } = req.params;
  const action = normalizeText(req.body?.action).toLowerCase();
  const reason = normalizeText(req.body?.reason);
  const allowedActions = ['approve', 'reject', 'request_changes', 'suspend', 'reinstate'];

  if (!uid) return res.status(400).json({ success: false, error: 'A valid organization UID is required.' });
  if (!allowedActions.includes(action)) return res.status(400).json({ success: false, error: 'Invalid organization action.' });
  if (action === 'request_changes' && !hasRequestChangesReason(reason)) {
    return res.status(400).json({
      success: false,
      error: 'A reason is required when requesting changes.',
    });
  }

  try {
    const authUser = await ensureAuthUser(uid);
    if (!authUser) return res.status(404).json({ success: false, error: 'Firebase Auth user no longer exists.' });
    if (authUser.customClaims?.role === 'admin') {
      return res.status(400).json({ success: false, error: 'An administrator account cannot be processed as an organization application.' });
    }

    const profileRef = db.collection('organizations').doc(uid);
    const applicationRef = db.collection('organizationApplications').doc(uid);
    const [profileSnapshot, applicationSnapshot] = await Promise.all([profileRef.get(), applicationRef.get()]);
    const profile = profileSnapshot.exists ? profileSnapshot.data() : null;
    const application = applicationSnapshot.exists ? applicationSnapshot.data() : null;
    const previousStatus = normalizeOrganizationStatus(application?.status || profile?.verificationStatus || profile?.status);

    if (action === 'approve' && previousStatus === 'approved') {
      return res.status(409).json({ success: false, error: 'This organization is already approved.' });
    }
    if (action === 'reject' && !['pending', 'needs_changes'].includes(previousStatus)) {
      return res.status(409).json({ success: false, error: 'Only pending or needs-changes applications can be rejected.' });
    }
    if (action === 'request_changes' && previousStatus !== 'pending') {
      return res.status(409).json({ success: false, error: 'Changes can only be requested for pending applications.' });
    }
   if (action === 'suspend' && previousStatus === 'suspended') {
  return res.status(409).json({
    success: false,
    error: 'Organization is already suspended.',
  });
}

if (action === 'suspend' && previousStatus !== 'approved') {
  return res.status(409).json({
    success: false,
    error: 'Only approved organizations can be suspended.',
  });
}
    if (action === 'reinstate' && previousStatus !== 'suspended') {
      return res.status(409).json({ success: false, error: 'Only suspended organizations can be reinstated.' });
    }
    if (action === 'approve' && !applicationSnapshot.exists) {
      return res.status(404).json({ success: false, error: 'Organization application not found.' });
    }

    const now = admin.firestore.FieldValue.serverTimestamp();
    const existingHistory = application?.decisionHistory || application?.history || profile?.decisionHistory || profile?.history || [];
    let newStatus;
    let actionType;

    if (action === 'approve') {
      newStatus = 'approved';
      actionType = 'ORGANIZATION_APPROVED';
      const appProfile = application.profile || {};
      const historyEntry = buildDecisionHistoryEntry(req, 'approved', previousStatus, newStatus, reason);
      const updatedHistory = appendDecisionHistory(existingHistory, historyEntry);
      await profileRef.set({
        uid,
        ...appProfile,
        verificationStatus: 'approved',
        status: 'approved',
        updatedAt: now,
        ...(profileSnapshot.exists ? {} : { createdAt: now }),
      }, { merge: true });
      await auth.setCustomUserClaims(uid, { ...(authUser.customClaims || {}), role: 'organization' });
      await applicationRef.set({
        status: 'approved',
        approvedBy: req.user.uid,
        approvedAt: now,
        decisionHistory: updatedHistory,
      }, { merge: true });
    } else if (action === 'reject') {
      newStatus = 'rejected';
      actionType = 'ORGANIZATION_REJECTED';
      const historyEntry = buildDecisionHistoryEntry(req, 'rejected', previousStatus, newStatus, reason);
      await applicationRef.set({
        status: 'rejected',
        rejectedBy: req.user.uid,
        rejectedAt: now,
        decisionReason: reason || null,
        decisionHistory: appendDecisionHistory(existingHistory, historyEntry),
      }, { merge: true });
      if (profileSnapshot.exists) await profileRef.set({ verificationStatus: 'rejected', status: 'rejected', updatedAt: now }, { merge: true });
    } else if (action === 'request_changes') {
      newStatus = 'needs_changes';
      actionType = 'ORGANIZATION_CHANGES_REQUESTED';
      const historyEntry = buildDecisionHistoryEntry(req, 'changes_requested', previousStatus, newStatus, reason);
      await applicationRef.set({
        status: 'needs_changes',
        changesRequestedBy: req.user.uid,
        changesRequestedAt: now,
        changesRequestedReason: reason || null,
        decisionHistory: appendDecisionHistory(existingHistory, historyEntry),
      }, { merge: true });
      if (profileSnapshot.exists) {
        await profileRef.set({
          verificationStatus: 'needs_changes',
          status: 'needs_changes',
          updatedAt: now,
        }, { merge: true });
      }
    } else if (action === 'suspend') {
      newStatus = 'suspended';
      actionType = 'ORGANIZATION_SUSPENDED';
      const historyEntry = buildDecisionHistoryEntry(req, 'suspended', previousStatus, newStatus, reason);
      await auth.updateUser(uid, { disabled: true });
      await profileRef.set({ verificationStatus: 'suspended', status: 'suspended', suspendedBy: req.user.uid, suspendedAt: now, previousDisabledState: authUser.disabled, updatedAt: now }, { merge: true });
      if (applicationSnapshot.exists) await applicationRef.set({ status: 'suspended', suspendedBy: req.user.uid, suspendedAt: now, previousDisabledState: authUser.disabled, decisionHistory: appendDecisionHistory(existingHistory, historyEntry) }, { merge: true });
    } else {
      newStatus = 'approved';
      actionType = 'ORGANIZATION_REINSTATED';
      const historyEntry = buildDecisionHistoryEntry(req, 'reinstated', previousStatus, newStatus, reason);
      const priorDisabled = profile?.previousDisabledState ?? application?.previousDisabledState;
      if (priorDisabled === false || priorDisabled === undefined) await auth.updateUser(uid, { disabled: false });
      await profileRef.set({ verificationStatus: 'approved', status: 'approved', reinstatedBy: req.user.uid, reinstatedAt: now, updatedAt: now }, { merge: true });
      if (applicationSnapshot.exists) await applicationRef.set({ status: 'approved', reinstatedBy: req.user.uid, reinstatedAt: now, decisionHistory: appendDecisionHistory(existingHistory, historyEntry) }, { merge: true });
    }

    try {
      await audit(req, actionType, uid, 'organization', previousStatus, newStatus, reason);
    } catch (auditError) {
      console.error('Organization action succeeded but audit logging failed:', auditError);
      return res.status(500).json({
        success: false,
        error: 'The organization action was applied, but its audit log could not be written. Retry carefully.',
        operationApplied: true,
      });
    }

    return res.status(200).json({ success: true, message: 'Organization status updated.', uid, status: newStatus });
  } catch (error) {
    console.error('Error updating organization status:', error);
    if (getErrorCode(error) === 'auth/user-not-found') {
      return res.status(404).json({ success: false, error: 'Firebase Auth user no longer exists.' });
    }
    return res.status(500).json({ success: false, error: 'Unable to update organization status.' });
  }
};

export const listUsers = async (req, res) => {
  try {
    const search = normalizeText(req.query.search).toLowerCase();
    const roleFilter = normalizeText(req.query.role).toLowerCase();
    const statusFilter = normalizeText(req.query.status).toLowerCase();

    const [authUsers, profileCollections] = await Promise.all([
  getAllAuthUsers(),
  Promise.all([
    db.collection('students').get(),
    db.collection('organizations').get(),
  ]),
]);
    const profileMap = new Map();
    profileCollections[0].docs.forEach((doc) => profileMap.set(doc.id, { role: 'student', profile: serializeDocument(doc) }));
    profileCollections[1].docs.forEach((doc) => profileMap.set(doc.id, { role: 'organization', profile: serializeDocument(doc) }));

    const data = authUsers.map((authUser) => {
      const known = profileMap.get(authUser.uid);
      const role = USER_ROLES.includes(authUser.customClaims?.role) ? authUser.customClaims.role : (known?.role || null);
      const profile = known?.profile || {};
      return {
        uid: authUser.uid,
        name: authUser.displayName || profile.fullName || profile.organizationName || '',
        email: authUser.email || profile.email || profile.contactEmail || '',
        role,
        university: profile.university || '',
        accountStatus: authUser.disabled ? 'Disabled' : 'Active',
        disabled: authUser.disabled,
        createdAt: serialize(authUser.metadata?.creationTime),
      };
    }).filter((item) => {
      const haystack = `${item.name} ${item.email} ${item.uid}`.toLowerCase();
      return (!search || haystack.includes(search))
        && (!roleFilter || item.role === roleFilter)
        && (!statusFilter || item.accountStatus.toLowerCase() === statusFilter);
    });

    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error listing users:', error);
    return res.status(500).json({ success: false, error: 'Unable to load users.' });
  }
};

export const getUserDetails = async (req, res) => {
  const { uid } = req.params;
  try {
    const [authUser, studentSnapshot, organizationSnapshot] = await Promise.all([
      ensureAuthUser(uid),
      db.collection('students').doc(uid).get(),
      db.collection('organizations').doc(uid).get(),
    ]);
    if (!authUser) return res.status(404).json({ success: false, error: 'Firebase Auth user not found.' });

    const profileSnapshot = studentSnapshot.exists ? studentSnapshot : organizationSnapshot;
    const profile = profileSnapshot.exists ? serializeDocument(profileSnapshot) : null;
    const role = USER_ROLES.includes(authUser.customClaims?.role)
      ? authUser.customClaims.role
      : (studentSnapshot.exists ? 'student' : organizationSnapshot.exists ? 'organization' : null);

    return res.status(200).json({
      success: true,
      data: {
        uid,
        name: authUser.displayName || profile?.fullName || profile?.organizationName || '',
        email: authUser.email || profile?.email || profile?.contactEmail || '',
        role,
        university: profile?.university || '',
        profile,
        disabled: authUser.disabled,
        accountStatus: authUser.disabled ? 'Disabled' : 'Active',
        createdAt: serialize(authUser.metadata?.creationTime),
      },
    });
  } catch (error) {
    console.error('Error loading user details:', error);
    return res.status(500).json({ success: false, error: 'Unable to load user details.' });
  }
};

export const updateUserAccount = async (req, res) => {
  const { uid } = req.params;
  const action = normalizeText(req.body?.action).toLowerCase();
  if (!['disable', 'reactivate'].includes(action)) {
    return res.status(400).json({ success: false, error: 'Invalid account action.' });
  }

  try {
    const target = await ensureAuthUser(uid);
    if (!target) return res.status(404).json({ success: false, error: 'Firebase Auth user not found.' });
    if (uid === req.user.uid) {
      return res.status(400).json({ success: false, error: 'Administrators cannot disable or reactivate their own account.' });
    }
    if (target.customClaims?.role === 'admin' && action === 'disable') {
  const allUsers = await getAllAuthUsers();
  const activeAdmins = allUsers.filter((user) =>
    !user.disabled && user.customClaims?.role === 'admin'
  );

  if (activeAdmins.length <= 1) {
    return res.status(409).json({
      success: false,
      error: 'The last active administrator cannot be disabled.',
    });
  }
}
    if ((action === 'disable' && target.disabled) || (action === 'reactivate' && !target.disabled)) {
      return res.status(409).json({
        success: false,
        error: action === 'disable' ? 'This account is already disabled.' : 'This account is already active.',
      });
    }

    await auth.updateUser(uid, { disabled: action === 'disable' });
    const newState = action === 'disable' ? 'Disabled' : 'Active';
    const actionType = action === 'disable' ? 'USER_DISABLED' : 'USER_REACTIVATED';
    try {
      await audit(req, actionType, uid, 'user', target.disabled ? 'Disabled' : 'Active', newState, req.body?.reason);
    } catch (auditError) {
      console.error('User action succeeded but audit logging failed:', auditError);
      return res.status(500).json({
        success: false,
        error: 'The account action was applied, but its audit log could not be written.',
        operationApplied: true,
      });
    }

    return res.status(200).json({ success: true, message: `Account ${action === 'disable' ? 'disabled' : 'reactivated'} successfully.`, uid, accountStatus: newState });
  } catch (error) {
    console.error('Error updating user account:', error);
    if (getErrorCode(error) === 'auth/user-not-found') {
      return res.status(404).json({ success: false, error: 'Firebase Auth user not found.' });
    }
    return res.status(500).json({ success: false, error: 'Unable to update account status.' });
  }
};

export const changeUserRole = async (req, res) => {
  const { uid } = req.params;
  const role = normalizeText(req.body?.role).toLowerCase();
  if (!['student', 'organization'].includes(role)) {
    return res.status(400).json({ success: false, error: 'Only student or organization roles can be assigned from the dashboard.' });
  }

  try {
    const target = await ensureAuthUser(uid);
    if (!target) return res.status(404).json({ success: false, error: 'Firebase Auth user not found.' });
    if (uid === req.user.uid) return res.status(400).json({ success: false, error: 'You cannot modify your own role.' });

    const previousRole = target.customClaims?.role || null;
    if (previousRole === 'admin') return res.status(400).json({ success: false, error: 'Administrators cannot be reassigned through this dashboard.' });
    if (previousRole === role) return res.status(409).json({ success: false, error: `The user already has the ${role} role.` });

    const [studentSnapshot, organizationSnapshot] = await Promise.all([
      db.collection('students').doc(uid).get(),
      db.collection('organizations').doc(uid).get(),
    ]);
    if (role === 'student' && !studentSnapshot.exists) {
      return res.status(409).json({ success: false, error: 'Cannot assign the student role because this account has no students profile.' });
    }
    if (role === 'organization' && !organizationSnapshot.exists) {
      return res.status(409).json({ success: false, error: 'Cannot assign the organization role because this account has no organizations profile.' });
    }

    await auth.setCustomUserClaims(uid, { ...(target.customClaims || {}), role });
    try {
      await audit(req, 'USER_ROLE_CHANGED', uid, 'user', previousRole, role, req.body?.reason);
    } catch (auditError) {
      return res.status(500).json({
        success: false,
        error: 'The role was changed, but its audit log could not be written.',
        operationApplied: true,
      });
    }
    return res.status(200).json({ success: true, message: 'User role updated.', uid, role });
  } catch (error) {
    console.error('Error changing user role:', error);
    return res.status(500).json({ success: false, error: 'Unable to change user role.' });
  }
};

export const listAuditLogs = async (req, res) => {
  try {
    const action = normalizeText(req.query.action).toUpperCase();
    const target = normalizeText(req.query.target);
    let query = db.collection('adminAuditLogs').orderBy('timestamp', 'desc').limit(100);
    if (action) query = db.collection('adminAuditLogs').where('actionType', '==', action).limit(100);
    const snapshot = await query.get();
    const data = snapshot.docs
      .map((doc) => ({ id: doc.id, ...serializeDocument(doc) }))
      .filter((item) => !target || item.targetUid === target);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error listing audit logs:', error);
    return res.status(500).json({ success: false, error: 'Unable to load audit logs.' });
  }
};
