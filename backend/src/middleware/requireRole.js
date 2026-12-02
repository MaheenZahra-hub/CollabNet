import { db } from '../config/firebaseAdmin.js';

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
    const [applicationSnapshot, profileSnapshot] = await Promise.all([
      db.collection('organizationApplications').doc(req.user.uid).get(),
      db.collection('organizations').doc(req.user.uid).get(),
    ]);
    const application = applicationSnapshot.exists ? applicationSnapshot.data() : null;
    const profile = profileSnapshot.exists ? profileSnapshot.data() : null;
    const applicationStatus = typeof application?.status === 'string'
      ? application.status.trim().toLowerCase().replace(/[\s-]+/g, '_')
      : '';
    const profileStatus = typeof (profile?.verificationStatus || profile?.status) === 'string'
      ? (profile.verificationStatus || profile.status).trim().toLowerCase().replace(/[\s-]+/g, '_')
      : '';

    const explicitNonApproved = ['pending', 'rejected', 'needs_changes', 'suspended'].includes(applicationStatus)
      || ['pending', 'rejected', 'needs_changes', 'suspended'].includes(profileStatus);
    const isApproved = !explicitNonApproved
      && (
        applicationStatus === 'approved'
        || (!application
          && ['approved', 'verified'].includes(profileStatus))
      );

    if (!isApproved) {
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
