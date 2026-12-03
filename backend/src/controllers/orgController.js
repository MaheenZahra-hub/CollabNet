/**
 * @file orgController.js
 * @description Handles organization profile create/read operations in Firestore.
 * ES Module compatible ("type": "module").
 */

import { auth, db, admin } from '../config/firebaseAdmin.js';
import { updateOrganizationStatus as applyAuditedOrganizationStatus } from './adminController.js';
import {
  buildOrganizationEventPayload,
  isOpportunityOpen,
} from '../utils/organizationEvent.js';
import {
  buildOrganizationApplicationView,
  persistOrganizationApplication,
} from '../utils/organizationApplication.js';
import { expireDueOrganizationEvents } from '../services/organizationEventExpiration.js';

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

const serializeOrganizationEvent = (document) => {
  const event = { id: document.id, ...document.data() };
  for (const field of [
    'startDate',
    'endDate',
    'eventDate',
    'applicationDeadline',
    'deadline',
    'createdAt',
    'updatedAt',
    'publishedAt',
    'expiredAt',
  ]) {
    if (event[field] && typeof event[field].toDate === 'function') {
      event[field] = event[field].toDate().toISOString();
    }
  }
  return event;
};

const eventTimestamp = (value) => {
  if (value && typeof value.toDate === 'function') return value.toDate().getTime();
  if (typeof value === 'string') {
    const parsed = new Date(value).getTime();
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
};

const normalizeText = (value) => (typeof value === 'string' ? value.trim() : '');
const serializeTimestamp = (value) => {
  if (value && typeof value.toDate === 'function') return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  return typeof value === 'string' ? value : null;
};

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
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: user identity unavailable.',
      });
    }

    // Only organization accounts can submit applications.
    // Approval is NOT required at this stage.
    if (req.user.role !== 'organization') {
      return res.status(403).json({
        success: false,
        error: 'Only organization accounts can submit organization applications.',
      });
    }

    const authUser = await auth.getUser(uid);
    const payload = buildOrganizationPayload(req.body);

    const result = await persistOrganizationApplication({
      db,
      uid,
      profile: payload,
      serverTimestamp: admin.firestore.FieldValue.serverTimestamp(),
      accountDisabled: authUser.disabled,
    });

    if (!result.submitted) {
      const conflicts = {
        approved_legacy_profile: {
          code: 'ORGANIZATION_ALREADY_APPROVED',
          error: 'This organization is already approved. Update its profile instead of submitting another application.',
        },
        pending_application: {
          code: 'ORGANIZATION_APPLICATION_PENDING',
          error: 'An organization application is already pending review.',
        },
        processed_application: {
          code: 'ORGANIZATION_APPLICATION_PROCESSED',
          error: 'This organization application has already been processed and cannot be resubmitted.',
        },
        terminal_legacy_profile: {
          code: 'ORGANIZATION_PROFILE_NOT_SUBMITTABLE',
          error: 'This organization profile cannot be reset for application. Contact an administrator.',
        },
        disabled_account: {
          code: 'ORGANIZATION_ACCOUNT_DISABLED',
          error: 'This organization account is disabled and cannot submit an application.',
        },
      };
      const conflict = conflicts[result.reason] || conflicts.processed_application;
      return res.status(result.reason === 'disabled_account' ? 403 : 409).json({
        success: false,
        ...conflict,
      });
    }

    return res.status(result.created ? 201 : 200).json({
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

    const [applicationSnapshot, profileSnapshot] = await Promise.all([
      db.collection('organizationApplications').doc(uid).get(),
      db.collection('organizations').doc(uid).get(),
    ]);
    const application = applicationSnapshot.exists ? applicationSnapshot.data() : null;
    const profile = profileSnapshot.exists ? profileSnapshot.data() : null;
    const view = buildOrganizationApplicationView(application, profile);

    return res.status(200).json({
      success: true,
      data: {
        ...view,
        submittedAt: serializeTimestamp(application?.submittedAt),
        lastResubmittedAt: serializeTimestamp(application?.lastResubmittedAt),
        updatedAt: serializeTimestamp(application?.updatedAt),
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
  req.body = { action: 'approve', reason: req.body?.reason || '' };
  return applyAuditedOrganizationStatus(req, res);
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
      data: { uid: userRecord.uid },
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
      ...payload,
      socialLinks: {
        ...(existingProfile.socialLinks || {}),
        ...payload.socialLinks,
      },
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      ...(existingSnapshot.exists ? {} : { createdAt: admin.firestore.FieldValue.serverTimestamp() }),
    };

    const applicationRef = db.collection('organizationApplications').doc(orgUid);
    const applicationSnapshot = await applicationRef.get();
    const batch = db.batch();
    batch.set(docRef, profileToSave, { merge: true });
    if (applicationSnapshot.exists && applicationSnapshot.data()?.status === 'approved') {
      batch.set(applicationRef, {
        profile: profileToSave,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }, { merge: true });
    }
    await batch.commit();

    return res.status(existingSnapshot.exists ? 200 : 201).json({
      success: true,
      created: !existingSnapshot.exists,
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

export const listOrganizationEvents = async (req, res) => {
  try {
    await expireDueOrganizationEvents();
    const snapshot = await db.collection('events')
      .where('ownerUid', '==', req.user.uid)
      .get();

    const events = snapshot.docs
      .map(serializeOrganizationEvent)
      .sort((a, b) => eventTimestamp(b.updatedAt || b.createdAt) - eventTimestamp(a.updatedAt || a.createdAt));

    return res.status(200).json({ success: true, data: events });
  } catch (error) {
    console.error('Error listing organization events:', error);
    return res.status(500).json({ success: false, error: 'Unable to load organization events.' });
  }
};

export const createOrganizationEvent = async (req, res) => {
  try {
    const profileSnapshot = await db.collection('organizations').doc(req.user.uid).get();
    const profile = profileSnapshot.exists ? profileSnapshot.data() : {};
    const payload = buildOrganizationEventPayload(req.body);
    const now = admin.firestore.FieldValue.serverTimestamp();

    const eventRef = db.collection('events').doc();
    await eventRef.set({
      ...payload,
      ownerUid: req.user.uid,
      organization: profile.organizationName || '',
      orgName: profile.organizationName || '',
      role: 'organization',
      createdAt: now,
      updatedAt: now,
      publishedAt: ['published', 'active'].includes(payload.status) ? now : null,
    });

    return res.status(201).json({ success: true, data: { id: eventRef.id, ...payload } });
  } catch (error) {
    if (error.validationErrors) {
      return res.status(400).json({
        success: false,
        error: 'Please fix the highlighted validation issues.',
        validationErrors: error.validationErrors,
      });
    }
    console.error('Error creating organization event:', error);
    return res.status(500).json({ success: false, error: 'Unable to create organization event.' });
  }
};

export const listPublishedOrganizationEvents = async (_req, res) => {
  try {
    await expireDueOrganizationEvents();
    const snapshot = await db.collection('events')
      .where('status', 'in', ['published', 'active'])
      .get();
    const events = snapshot.docs
      .filter((document) => isOpportunityOpen(document.data()))
      .map(serializeOrganizationEvent)
      .sort((a, b) => eventTimestamp(b.createdAt) - eventTimestamp(a.createdAt));

    return res.status(200).json({ success: true, data: events });
  } catch (error) {
    console.error('Error listing published organization events:', error);
    return res.status(500).json({ success: false, error: 'Unable to load published opportunities.' });
  }
};

export const getOpportunityApplication = async (req, res) => {
  try {
    await expireDueOrganizationEvents();
    const snapshot = await db.collection('events').doc(req.params.id).get();
    if (!snapshot.exists) {
      return res.status(404).json({ success: false, error: 'Opportunity not found.' });
    }

    const event = snapshot.data();
    if (!isOpportunityOpen(event)) {
      return res.status(410).json({ success: false, error: 'Applications are closed for this opportunity.' });
    }
    if (event.applicationMethod === 'internal') {
      return res.status(409).json({
        success: false,
        error: 'Internal applications are unavailable until persistent application records are supported.',
      });
    }
    const applicationUrl = event.applicationUrl || event.applyUrl;
    if (!applicationUrl || !isHttpUrl(applicationUrl)) {
      return res.status(409).json({ success: false, error: 'This opportunity has no application link.' });
    }

    return res.status(200).json({ success: true, data: { applicationUrl } });
  } catch (error) {
    console.error('Error checking opportunity application availability:', error);
    return res.status(500).json({ success: false, error: 'Unable to check application availability.' });
  }
};

export const updateOrganizationEvent = async (req, res) => {
  try {
    const eventRef = db.collection('events').doc(req.params.id);
    const snapshot = await eventRef.get();
    if (!snapshot.exists) {
      return res.status(404).json({ success: false, error: 'Event not found.' });
    }
    if (snapshot.data().ownerUid !== req.user.uid) {
      return res.status(403).json({ success: false, error: 'You cannot modify another organization\'s event.' });
    }

    const payload = buildOrganizationEventPayload(req.body);
    const now = admin.firestore.FieldValue.serverTimestamp();
    await eventRef.set({
      ...payload,
      updatedAt: now,
      ...(snapshot.data().publishedAt ? {} : (
        ['published', 'active'].includes(payload.status)
          ? { publishedAt: now }
          : {}
      )),
    }, { merge: true });

    return res.status(200).json({ success: true, data: { id: snapshot.id, ...payload } });
  } catch (error) {
    if (error.validationErrors) {
      return res.status(400).json({
        success: false,
        error: 'Please fix the highlighted validation issues.',
        validationErrors: error.validationErrors,
      });
    }
    console.error('Error updating organization event:', error);
    return res.status(500).json({ success: false, error: 'Unable to update organization event.' });
  }
};

export const deleteOrganizationEvent = async (req, res) => {
  try {
    const eventRef = db.collection('events').doc(req.params.id);
    const snapshot = await eventRef.get();
    if (!snapshot.exists) {
      return res.status(404).json({ success: false, error: 'Event not found.' });
    }
    if (snapshot.data().ownerUid !== req.user.uid) {
      return res.status(403).json({ success: false, error: 'You cannot modify another organization\'s event.' });
    }

    await eventRef.delete();
    return res.status(200).json({ success: true, message: 'Event deleted.' });
  } catch (error) {
    console.error('Error deleting organization event:', error);
    return res.status(500).json({ success: false, error: 'Unable to delete organization event.' });
  }
};
