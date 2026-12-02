import { auth, db } from '../config/firebaseAdmin.js';
import { isOrganizationApproved } from '../utils/organizationApproval.js';

export function requireOrganizationRole(req, res, next) {
  if (req.user?.role !== 'organization') {
    return res.status(403).json({ success: false, error: 'Forbidden: organization role required.' });
  }

  next();
}

export async function requireApprovedOrganizationRole(req, res, next) {
  if (!req.user?.uid) {
    return res.status(401).json({ success: false, error: 'Unauthorized: user identity unavailable.' });
  }
  if (req.user.role !== 'organization') {
    return res.status(403).json({ success: false, error: 'Forbidden: approved organization role required.' });
  }

  try {
    const [applicationSnapshot, profileSnapshot, account] = await Promise.all([
      db.collection('organizationApplications').doc(req.user.uid).get(),
      db.collection('organizations').doc(req.user.uid).get(),
      auth.getUser(req.user.uid),
    ]);
    const application = applicationSnapshot.exists ? applicationSnapshot.data() : null;
    const profile = profileSnapshot.exists ? profileSnapshot.data() : null;
    if (!isOrganizationApproved(application, profile, account.disabled)) {
      return res.status(403).json({
        success: false,
        error: 'Organization approval is required before accessing this profile.',
      });
    }

    next();
  } catch (error) {
    console.error('Unable to verify organization approval:', error);
    return res.status(500).json({
      success: false,
      error: 'Unable to verify organization approval.',
    });
  }
}

export function requireAdminRole(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Forbidden: administrator role required.' });
  }

  next();
}

export function requireStudentRole(req, res, next) {
  if (req.user?.role !== 'student') {
    return res.status(403).json({ success: false, error: 'Forbidden: student role required.' });
  }

  next();
}
