/**
 * @file orgController.js
 * @description Handles organization profile create/read operations in Firestore.
 * ES Module compatible ("type": "module").
 */

import { auth, db, admin } from '../config/firebaseAdmin.js';

const allowedCategories = [
  'Tech Club',
  'Academic Society',
  'Cultural Society',
  'Sports Club',
  'NGO / Social Initiative',
  'Student Startup',
];
const allowedAvatarIcons = ['graduation-cap', 'users', 'book', 'code', 'lightbulb', 'globe', 'building'];
const allowedFocusAreas = [
  'Coding',
  'Workshops',
  'Community Service',
  'Research',
  'Entrepreneurship',
  'Mentorship',
  'Competitions',
  'Networking',
  'Design',
  'Innovation',
];

const normalizeText = (value) => (typeof value === 'string' ? value.trim() : '');

const isValidEmail = (value) => {
  if (!value || value.length > 254) return false;
  return /^[A-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i.test(value);
};

const isValidHostname = (hostname) => {
  if (hostname.startsWith('[') && hostname.endsWith(']')) return true;
  const normalized = hostname.endsWith('.') ? hostname.slice(0, -1) : hostname;
  if (normalized.length > 253 || !normalized.includes('.')) return false;

  return normalized.split('.').every((label) => (
    label.length > 0
    && label.length <= 63
    && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label)
  ));
};

const isHttpUrl = (value) => {
  if (typeof value !== 'string') return false;

  const trimmed = value.trim();
  if (!trimmed) return false;

  try {
    const url = new URL(trimmed);
    return ['http:', 'https:'].includes(url.protocol)
      && isValidHostname(url.hostname)
      && trimmed.length <= 2048;
  } catch (error) {
    return false;
  }
};

const isUrlForDomain = (value, domain) => {
  if (!isHttpUrl(value)) return false;

  const hostname = new URL(value.trim()).hostname.toLowerCase();
  return hostname === domain || hostname.endsWith(`.${domain}`);
};

const normalizeInstagramValue = (value) => {
  if (typeof value !== 'string') return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('@')) {
    const handle = trimmed.slice(1);
    return /^[a-zA-Z0-9._]{1,30}$/.test(handle)
      && !handle.startsWith('.')
      && !handle.endsWith('.')
      ? `@${handle}`
      : null;
  }

  if (/^[a-zA-Z0-9._]{1,30}$/.test(trimmed)) {
    return !trimmed.startsWith('.') && !trimmed.endsWith('.') ? `@${trimmed}` : null;
  }

  try {
    const url = new URL(trimmed);
    const hostname = url.hostname.toLowerCase();
    if (
      !isHttpUrl(trimmed)
      || (hostname !== 'instagram.com' && !hostname.endsWith('.instagram.com'))
    ) {
      return null;
    }

    const path = url.pathname.replace(/^\/+|\/+$/g, '').replace(/^@/, '');
    const handle = path.split('/')[0];
    return /^[a-zA-Z0-9._]{1,30}$/.test(handle)
      && !handle.startsWith('.')
      && !handle.endsWith('.')
      ? `@${handle}`
      : null;
  } catch (error) {
    return null;
  }
};

const sanitizeSocialLinks = (socialLinks = {}) => {
  const sanitizedLinks = {};
  if (Object.hasOwn(socialLinks, 'website')) {
    const website = normalizeText(socialLinks.website);
    sanitizedLinks.website = website && isHttpUrl(website) ? website : null;
  }
  if (Object.hasOwn(socialLinks, 'linkedin')) {
    const linkedin = normalizeText(socialLinks.linkedin);
    sanitizedLinks.linkedin = linkedin && isUrlForDomain(linkedin, 'linkedin.com') ? linkedin : null;
  }
  if (Object.hasOwn(socialLinks, 'instagram')) {
    const instagram = normalizeText(socialLinks.instagram);
    sanitizedLinks.instagram = instagram ? normalizeInstagramValue(instagram) : null;
  }
  for (const field of ['portfolioUrl', 'githubUrl', 'verificationUrl']) {
    if (Object.hasOwn(socialLinks, field)) {
      const value = normalizeText(socialLinks[field]);
      sanitizedLinks[field] = value && isHttpUrl(value) ? value : null;
    }
  }

  return sanitizedLinks;
};

const sanitizeFocusAreas = (focusAreas) => {
  if (!Array.isArray(focusAreas)) {
    return [];
  }

  const unique = [];
  for (const area of focusAreas) {
    const value = normalizeText(area);
    if (!value || !allowedFocusAreas.includes(value)) {
      continue;
    }

    if (!unique.includes(value)) {
      unique.push(value);
    }
  }

  return unique;
};

const buildOrganizationPayload = (body = {}) => {
  const organizationName = normalizeText(body.organizationName);
  const category = normalizeText(body.category);
  const university = normalizeText(body.university);
  const contactEmail = normalizeText(body.contactEmail).toLowerCase();
  const tagline = normalizeText(body.tagline);
  const about = normalizeText(body.about);
  const logoUrl = normalizeText(body.logoUrl);
  const avatarIcon = normalizeText(body.avatarIcon);

  const errors = [];
  const optionalTextFields = [
    ['objectives', 'Organization objectives', 2000],
    ['industry', 'Industry / domain', 120],
    ['contactPersonName', 'Contact person name', 100],
    ['contactPersonRole', 'Contact person role', 100],
    ['city', 'City', 100],
    ['country', 'Country', 100],
    ['address', 'Physical address', 300],
  ];
  const optionalText = {};
  for (const [field, label, maxLength] of optionalTextFields) {
    const value = body[field];
    if (value === undefined) continue;
    if (value != null && typeof value !== 'string') {
      errors.push(`${label} must be text.`);
      continue;
    }

    const normalized = normalizeText(value);
    if (normalized.length > maxLength) {
      errors.push(`${label} must be ${maxLength} characters or fewer.`);
    }
    optionalText[field] = normalized;
  }
  const contactPhone = body.contactPhone == null ? '' : normalizeText(body.contactPhone);
  if (body.contactPhone != null && typeof body.contactPhone !== 'string') {
    errors.push('Contact phone number must be text.');
  } else if (contactPhone) {
    const digitCount = contactPhone.replace(/\D/g, '').length;
    if (
      contactPhone.length > 40
      || !/^[+]?[\d\s().-]+$/.test(contactPhone)
      || digitCount < 7
      || digitCount > 15
    ) {
      errors.push('Enter a valid contact phone number with 7 to 15 digits and at most 40 characters.');
    }
  }

  for (const field of [
    'tagline', 'logoUrl', 'website', 'linkedin', 'instagram', 'avatarIcon',
    'portfolioUrl', 'githubUrl', 'verificationUrl',
  ]) {
    if (body[field] != null && typeof body[field] !== 'string') {
      errors.push(`${field} must be text.`);
    }
  }
  if (body.socialLinks != null
    && (typeof body.socialLinks !== 'object' || Array.isArray(body.socialLinks))) {
    errors.push('Social links must be provided as an object.');
  }

  if (!organizationName) {
    errors.push('Organization name is required.');
  } else if (organizationName.length < 2) {
    errors.push('Organization name must be at least 2 characters.');
  } else if (organizationName.length > 80) {
    errors.push('Organization name must be 80 characters or fewer.');
  }

  if (!allowedCategories.includes(category)) {
    errors.push('Please select a valid organization category.');
  }

  if (!university) {
    errors.push('University affiliation is required.');
  } else if (university.length < 2) {
    errors.push('University affiliation must be at least 2 characters.');
  } else if (university.length > 120) {
    errors.push('University affiliation must be 120 characters or fewer.');
  }

  if (!isValidEmail(contactEmail)) {
    errors.push('A valid official contact email is required.');
  }

  if (tagline && tagline.length > 120) {
    errors.push('Tagline must be 120 characters or fewer.');
  }

  if (!about) {
    errors.push('Please provide a short mission or about section.');
  } else if (about.length < 10) {
    errors.push('About / mission text must be at least 10 characters.');
  } else if (about.length > 2000) {
    errors.push('About / mission text must be 2000 characters or fewer.');
  }

  const socialLinkInput = body.socialLinks && typeof body.socialLinks === 'object' && !Array.isArray(body.socialLinks)
    ? body.socialLinks
    : {
      ...(body.website !== undefined && { website: body.website }),
      ...(body.linkedin !== undefined && { linkedin: body.linkedin }),
      ...(body.instagram !== undefined && { instagram: body.instagram }),
      ...(body.portfolioUrl !== undefined && { portfolioUrl: body.portfolioUrl }),
      ...(body.githubUrl !== undefined && { githubUrl: body.githubUrl }),
      ...(body.verificationUrl !== undefined && { verificationUrl: body.verificationUrl }),
    };
  if (body.socialLinks && typeof body.socialLinks === 'object' && !Array.isArray(body.socialLinks)) {
    for (const field of [
      'website', 'linkedin', 'instagram', 'portfolioUrl', 'githubUrl', 'verificationUrl',
    ]) {
      if (socialLinkInput[field] != null && typeof socialLinkInput[field] !== 'string') {
        errors.push(`${field} must be text.`);
      }
    }
  }
  const socialLinks = sanitizeSocialLinks(socialLinkInput);

  if (socialLinkInput.website && !socialLinks.website) {
    errors.push('Official website must be a valid http or https URL.');
  }

  if (socialLinkInput.linkedin && !socialLinks.linkedin) {
    errors.push('LinkedIn page must be a valid LinkedIn URL.');
  }

  if (logoUrl && !isHttpUrl(logoUrl)) {
    errors.push('Logo URL must be a valid http or https URL.');
  }

  if (avatarIcon && !allowedAvatarIcons.includes(avatarIcon)) {
    errors.push('Please select a valid organization placeholder icon.');
  }

  if (socialLinkInput.instagram && !socialLinks.instagram) {
    errors.push('Instagram handle or URL is invalid.');
  }
  for (const [field, label] of [
    ['portfolioUrl', 'Portfolio URL'],
    ['githubUrl', 'GitHub URL'],
    ['verificationUrl', 'Organization registration / verification link'],
  ]) {
    if (socialLinkInput[field] && !socialLinks[field]) {
      errors.push(`${label} must be a valid http or https URL.`);
    }
  }

  const submittedFocusAreas = body.focusAreas === undefined ? [] : body.focusAreas;
  const focusAreas = sanitizeFocusAreas(submittedFocusAreas);
  if (!Array.isArray(submittedFocusAreas)
    || focusAreas.length !== submittedFocusAreas.length
    || focusAreas.length !== new Set(submittedFocusAreas.map(normalizeText)).size) {
    errors.push('Please select valid, unique focus areas.');
  }

  if (errors.length) {
    const error = new Error('Validation failed');
    error.validationErrors = errors;
    throw error;
  }

  const normalizedProfile = {
    organizationName,
    category,
    university,
    contactEmail,
    ...optionalText,
    ...(body.contactPhone !== undefined && { contactPhone }),
    tagline: tagline || '',
    about,
    socialLinks,
    focusAreas,
    logoUrl: logoUrl || null,
    avatarIcon: avatarIcon || null,
  };

  return normalizedProfile;
};

export const submitOrganizationApplication = async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      return res.status(401).json({ success: false, error: 'Unauthorized: user identity unavailable.' });
    }

    if (req.user.role === 'organization') {
      return res.status(409).json({ success: false, error: 'This account is already an approved organization.' });
    }

    const payload = buildOrganizationPayload(req.body);
    const applicationRef = db.collection('organizationApplications').doc(uid);
    const existingApplication = await applicationRef.get();

    if (existingApplication.exists && existingApplication.data().status !== 'pending') {
      return res.status(409).json({
        success: false,
        error: 'An organization application for this account has already been processed.',
      });
    }

    const now = admin.firestore.FieldValue.serverTimestamp();
    await applicationRef.set({
      uid,
      profile: payload,
      status: 'pending',
      updatedAt: now,
      ...(existingApplication.exists ? {} : { submittedAt: now }),
    });

    return res.status(existingApplication.exists ? 200 : 201).json({
      success: true,
      status: 'pending',
      message: 'Organization application submitted for administrator approval.',
    });
  } catch (error) {
    console.error('Error submitting organization application:', error);

    if (error.validationErrors) {
      return res.status(400).json({
        success: false,
        error: 'Please fix the highlighted validation issues.',
        validationErrors: error.validationErrors,
      });
    }

    return res.status(500).json({
      success: false,
      error: error.message || 'Unable to submit organization application.',
    });
  }
};

export const getMyOrganizationApplication = async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      return res.status(401).json({ success: false, error: 'Unauthorized: user identity unavailable.' });
    }

    const application = await db.collection('organizationApplications').doc(uid).get();
    if (!application.exists) {
      return res.status(404).json({ success: false, error: 'Organization application not found.' });
    }

    return res.status(200).json({
      success: true,
      data: {
        status: application.data().status,
        profile: application.data().profile,
      },
    });
  } catch (error) {
    console.error('Error fetching organization application:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Unable to load organization application.',
    });
  }
};

export const listOrganizationApplications = async (req, res) => {
  try {
    const applications = await db.collection('organizationApplications')
      .where('status', '==', 'pending')
      .get();

    return res.status(200).json({
      success: true,
      data: applications.docs.map((document) => ({
        uid: document.id,
        ...document.data(),
      })),
    });
  } catch (error) {
    console.error('Error listing organization applications:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Unable to list organization applications.',
    });
  }
};

export const listRegisteredUsers = async (req, res) => {
  try {
    const [students, organizations] = await Promise.all([
      db.collection('students').limit(100).get(),
      db.collection('organizations').limit(100).get(),
    ]);

    const users = [
      ...students.docs.map((document) => {
        const profile = document.data();
        return {
          uid: document.id,
          role: 'student',
          name: profile.fullName || '',
          email: profile.email || '',
          university: profile.university || '',
        };
      }),
      ...organizations.docs.map((document) => {
        const profile = document.data();
        return {
          uid: document.id,
          role: 'organization',
          name: profile.organizationName || '',
          email: profile.contactEmail || '',
          university: profile.university || '',
        };
      }),
    ];

    return res.status(200).json({ success: true, data: users });
  } catch (error) {
    console.error('Error listing registered users:', error);
    return res.status(500).json({ success: false, error: 'Unable to load registered users.' });
  }
};

export const listOrganizationDirectory = async (req, res) => {
  try {
    const organizations = await db.collection('organizations').limit(100).get();
    const data = organizations.docs.map((document) => {
      const profile = document.data();
      return {
        uid: document.id,
        organizationName: profile.organizationName || '',
        category: profile.category || '',
        university: profile.university || '',
        tagline: profile.tagline || '',
        about: profile.about || '',
        website: profile.socialLinks?.website || '',
        logoUrl: profile.logoUrl || '',
        avatarIcon: profile.avatarIcon || '',
        focusAreas: Array.isArray(profile.focusAreas) ? profile.focusAreas : [],
      };
    });

    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error listing organization directory:', error);
    return res.status(500).json({ success: false, error: 'Unable to load organizations.' });
  }
};

export const approveOrganizationApplication = async (req, res) => {
  try {
    const { uid } = req.params;
    if (!uid || uid === req.user.uid) {
      return res.status(400).json({ success: false, error: 'A different applicant UID is required.' });
    }

    const applicationRef = db.collection('organizationApplications').doc(uid);
    const applicationSnapshot = await applicationRef.get();
    if (!applicationSnapshot.exists) {
      return res.status(404).json({ success: false, error: 'Organization application not found.' });
    }

    const application = applicationSnapshot.data();
    if (application.status !== 'pending' && application.status !== 'approved') {
      return res.status(409).json({ success: false, error: 'Organization application is not pending.' });
    }

    const applicant = await auth.getUser(uid);
    const organizationRef = db.collection('organizations').doc(uid);
    const profileSnapshot = await organizationRef.get();
    const profile = {
      uid,
      role: 'organization',
      ...application.profile,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      ...(profileSnapshot.exists ? {} : { createdAt: admin.firestore.FieldValue.serverTimestamp() }),
    };

    await organizationRef.set(profile, { merge: true });

    const existingClaims = applicant.customClaims || {};
    if (existingClaims.role !== 'organization') {
      await auth.setCustomUserClaims(uid, {
        ...existingClaims,
        role: 'organization',
      });
    }

    await applicationRef.set({
      status: 'approved',
      approvedBy: req.user.uid,
      approvedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });

    return res.status(200).json({
      success: true,
      message: 'Organization application approved.',
      uid,
    });
  } catch (error) {
    console.error('Error approving organization application:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Unable to approve organization application.',
    });
  }
};

export const getOrganizationProfile = async (req, res) => {
  try {
    if (!req.user || !req.user.uid) {
      return res.status(401).json({ success: false, error: 'Unauthorized: user identity unavailable.' });
    }

    const docRef = db.collection('organizations').doc(req.user.uid);
    const docSnapshot = await docRef.get();

    if (!docSnapshot.exists) {
      return res.status(404).json({ success: false, error: 'Organization profile not found.' });
    }

    return res.status(200).json({
      success: true,
      data: docSnapshot.data(),
    });
  } catch (error) {
    console.error('Error fetching organization profile:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Unable to load organization profile.',
    });
  }
};

export const registerOrganizationAccount = async (req, res) => {
  const email = normalizeText(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email)) {
    return res.status(400).json({ success: false, error: 'A valid email address is required.' });
  }
  if (!password.trim() || password.length < 8 || password.length > 4096) {
    return res.status(400).json({
      success: false,
      error: 'Password must be between 8 and 4096 characters and cannot be whitespace only.',
    });
  }

  let userRecord;
  try {
    userRecord = await auth.createUser({ email, password });
    await auth.setCustomUserClaims(userRecord.uid, {
      ...(userRecord.customClaims || {}),
      role: 'organization',
    });

    return res.status(201).json({
      success: true,
      data: { uid: userRecord.uid, role: 'organization' },
    });
  } catch (error) {
    if (userRecord?.uid) {
      try {
        await auth.deleteUser(userRecord.uid);
      } catch (cleanupError) {
        console.error('Unable to remove incomplete organization account:', cleanupError);
      }
    }

    if (error.code === 'auth/email-already-exists') {
      return res.status(409).json({
        success: false,
        error: 'An account with this email already exists. Sign in if it is already an organization account, or use another email.',
      });
    }

    console.error('Error creating organization account:', error);
    return res.status(500).json({
      success: false,
      error: 'Unable to create organization account.',
    });
  }
};

export const createOrUpdateOrganizationProfile = async (req, res) => {
  try {
    if (!req.user || !req.user.uid) {
      return res.status(401).json({ success: false, error: 'Unauthorized: user identity unavailable.' });
    }

    const orgUid = req.user.uid;
    const userRecord = await auth.getUser(orgUid);
    const existingClaims = userRecord.customClaims || {};
    if (existingClaims.role !== 'organization') {
      return res.status(403).json({
        success: false,
        error: 'Only organization accounts can create or update an organization profile.',
      });
    }

    const payload = buildOrganizationPayload(req.body);
    const docRef = db.collection('organizations').doc(orgUid);
    const existingSnapshot = await docRef.get();
    const existingProfile = existingSnapshot.exists ? existingSnapshot.data() : {};

    const profileToSave = {
      uid: orgUid,
      role: 'organization',
      ...payload,
      socialLinks: {
        ...(existingProfile.socialLinks || {}),
        ...payload.socialLinks,
      },
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      ...(existingSnapshot.exists ? {} : { createdAt: admin.firestore.FieldValue.serverTimestamp() }),
    };

    await docRef.set(profileToSave, { merge: true });

    return res.status(existingSnapshot.exists ? 200 : 201).json({
      success: true,
      created: !existingSnapshot.exists,
      role: 'organization',
      message: existingSnapshot.exists ? 'Organization profile updated successfully.' : 'Organization profile created successfully.',
    });
  } catch (error) {
    console.error('Error saving organization profile:', error);

    if (error.validationErrors) {
      return res.status(400).json({
        success: false,
        error: 'Please fix the highlighted validation issues.',
        validationErrors: error.validationErrors,
      });
    }

    return res.status(error.status || 500).json({
      success: false,
      error: error.message || 'Unable to save organization profile.',
    });
  }
};