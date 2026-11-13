export function requireOrganizationRole(req, res, next) {
  if (req.user?.role !== 'organization') {
    return res.status(403).json({ success: false, error: 'Forbidden: organization role required.' });
  }

  next();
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
