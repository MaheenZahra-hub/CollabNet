/**
 * @file studentModels.js
 * @description Foundational Firestore data models, normalizers, and composite key builders
 * for the CollabNet student ecosystem (Issue 1.2).
 */

import { serverTimestamp } from 'firebase/firestore';
import { normalizeText, normalizeUrl } from '../utils/formValidation.js';

export const SCHEMA_VERSION = 1;

/**
 * Canonical Firestore collection & subcollection constants aligned with existing CollabNet services.
 */
export const COLLECTIONS = {
  STUDENTS: 'students',
  PORTFOLIO_ITEMS_SUB: 'portfolioItems',         // students/{uid}/portfolioItems/{itemId}
  SAVED_OPPORTUNITIES_SUB: 'savedOpportunities', // students/{uid}/savedOpportunities/{oppId}
  PORTFOLIOS: 'portfolios',                       // portfolios/{uid}
  PORTFOLIO_PROJECTS: 'portfolio_projects',       // portfolio_projects/{projectId}
  CAREER_ROADMAPS: 'career_roadmaps',             // career_roadmaps/{roadmapId}
  ROADMAP_PROGRESS: 'roadmap_progress',           // roadmap_progress/{uid}_{roadmapId}
  EVENTS: 'events',                               // events/{eventId}
  OPPORTUNITIES: 'opportunities',                 // opportunities/{opportunityId}
  SAVED_OPPORTUNITIES: 'saved_opportunities',     // saved_opportunities/{uid}_{opportunityId}
  STUDENT_PROJECTS: 'studentProjects',            // studentProjects/{projectId}
  PROJECT_TASKS: 'project_tasks',                 // project_tasks/{taskId}
  STUDENT_TEAMS: 'studentTeams',                  // studentTeams/{teamId}
  TEAM_MEMBERSHIPS: 'team_memberships',           // team_memberships/{teamId}_{uid}
  TEAM_INVITES: 'teamInvites',                    // teamInvites/{inviteId}
  NOTIFICATIONS: 'notifications',                 // notifications/{notificationId}
  USER_SETTINGS: 'user_settings',                 // user_settings/{uid}
};

/**
 * Deterministic composite document IDs to prevent duplicate records per student.
 */
export const DOC_IDS = {
  roadmapProgress: (studentUid, roadmapId) => `${studentUid}_${roadmapId}`,
  savedOpportunity: (studentUid, opportunityId) => `${studentUid}_${opportunityId}`,
  teamMembership: (teamId, studentUid) => `${teamId}_${studentUid}`,
};

/**
 * Removes `undefined` keys so Firestore setDoc/updateDoc never throws invalid-argument errors,
 * while preserving `null`, `false`, `0`, `""`, and Firestore FieldValue sentinels.
 */
export const cleanFirestorePayload = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  return Object.fromEntries(
    Object.entries(obj).filter(([, value]) => value !== undefined)
  );
};

const assertUid = (uid, label = 'Student UID') => {
  if (!uid || typeof uid !== 'string' || !uid.trim()) {
    throw new Error(`${label} is required.`);
  }
  return uid.trim();
};

const sanitizeStringArray = (list, maxLen = 60, maxItems = 50) =>
  Array.from(
    new Set(
      (Array.isArray(list) ? list : [])
        .map((item) => normalizeText(String(item ?? '')))
        .filter((item) => item.length > 0 && item.length <= maxLen)
    )
  ).slice(0, maxItems);

// ============================================================================
// 1. STUDENT PROFILE (`students/{uid}`)
// ============================================================================
export const createStudentProfileModel = (uid, data = {}) => {
  const validUid = assertUid(uid);
  const cleanFullName = normalizeText(data.fullName || data.name || '');
  const parsedGradYear = Number(data.graduationYear);

  return cleanFirestorePayload({
    uid: validUid,
    role: 'student',
    email: (data.email || '').trim().toLowerCase(),
    fullName: cleanFullName,
    name: cleanFullName,
    headline: normalizeText(data.headline || '').slice(0, 120),
    bio: (data.bio || '').trim().slice(0, 250),
    experience: (data.experience || '').trim().slice(0, 1500),
    university: normalizeText(data.university || ''),
    degree: normalizeText(data.degree || ''),
    semester: normalizeText(data.semester || ''),
    graduationYear: Number.isInteger(parsedGradYear) && parsedGradYear > 1990 ? parsedGradYear : null,
    gradYear: Number.isInteger(parsedGradYear) && parsedGradYear > 1990 ? String(parsedGradYear) : '',
    skills: sanitizeStringArray(data.skills, 40, 25),
    tools: sanitizeStringArray(data.tools, 40, 25),
    softSkills: sanitizeStringArray(data.softSkills, 40, 25),
    interests: sanitizeStringArray(data.interests, 60, 20),
    links: {
      github: normalizeUrl(data.links?.github ?? data.githubUrl ?? ''),
      linkedin: normalizeUrl(data.links?.linkedin ?? data.linkedinUrl ?? ''),
      portfolio: normalizeUrl(data.links?.portfolio ?? data.portfolioUrl ?? ''),
    },
    alternateEmail: (data.alternateEmail || '').trim().toLowerCase(),
    phone: (data.phone || '').trim(),
    avatarUrl: normalizeUrl(data.avatarUrl || ''),
    profileCompleted: Boolean(data.profileCompleted),
    schemaVersion: SCHEMA_VERSION,
    createdAt: data.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

// ============================================================================
// 2. ROADMAP (`career_roadmaps/{id}`) & ROADMAP PROGRESS (`roadmap_progress/{uid}_{roadmapId}`)
// ============================================================================
export const createRoadmapModel = (creatorUid, data = {}) => {
  const validUid = assertUid(creatorUid, 'Creator UID');
  const milestones = Array.isArray(data.milestones)
    ? data.milestones.map((m, idx) => ({
        id: m?.id || `ms_${idx + 1}`,
        title: normalizeText(m?.title || `Milestone ${idx + 1}`),
        description: (m?.description || '').trim(),
        order: Number.isInteger(m?.order) ? m.order : idx,
        estimatedHours: Number(m?.estimatedHours) > 0 ? Number(m.estimatedHours) : null,
        resources: Array.isArray(m?.resources)
          ? m.resources.map((r) => ({
              title: normalizeText(r?.title || ''),
              url: normalizeUrl(r?.url || ''),
              type: r?.type || 'article',
            }))
          : [],
      }))
    : [];

  return cleanFirestorePayload({
    createdByUid: validUid,
    ownerStudentUid: data.ownerStudentUid || validUid,
    title: normalizeText(data.title || 'Untitled Career Roadmap'),
    targetRole: normalizeText(data.targetRole || ''),
    domain: normalizeText(data.domain || 'general').toLowerCase(),
    description: (data.description || '').trim(),
    difficulty: ['beginner', 'intermediate', 'advanced'].includes(data.difficulty)
      ? data.difficulty
      : 'beginner',
    isPublic: Boolean(data.isPublic),
    isAiGenerated: Boolean(data.isAiGenerated),
    milestones,
    totalMilestones: milestones.length,
    schemaVersion: SCHEMA_VERSION,
    createdAt: data.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const createRoadmapProgressModel = (studentUid, roadmapId, data = {}) => {
  const validUid = assertUid(studentUid);
  const validRoadmapId = assertUid(roadmapId, 'Roadmap ID');
  const completedMilestoneIds = sanitizeStringArray(data.completedMilestoneIds, 100, 200);
  const totalMilestones = Math.max(0, Number(data.totalMilestones) || 0);

  let computedPercent = Number(data.progressPercent);
  if (Number.isNaN(computedPercent) || data.progressPercent === undefined) {
    computedPercent =
      totalMilestones > 0
        ? Math.round((completedMilestoneIds.length / totalMilestones) * 100)
        : 0;
  }
  const progressPercent = Math.min(100, Math.max(0, computedPercent));

  const status = ['not_started', 'in_progress', 'completed'].includes(data.status)
    ? data.status
    : progressPercent >= 100
    ? 'completed'
    : completedMilestoneIds.length > 0
    ? 'in_progress'
    : 'not_started';

  return cleanFirestorePayload({
    id: DOC_IDS.roadmapProgress(validUid, validRoadmapId),
    studentUid: validUid,
    roadmapId: validRoadmapId,
    completedMilestoneIds,
    totalMilestones,
    progressPercent,
    status,
    notes: (data.notes || '').trim(),
    schemaVersion: SCHEMA_VERSION,
    startedAt: data.startedAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

// ============================================================================
// 3. PORTFOLIO (`portfolios/{uid}`) & PORTFOLIO PROJECTS (`portfolio_projects/{id}`)
// ============================================================================
export const createPortfolioModel = (studentUid, data = {}) => {
  const validUid = assertUid(studentUid);
  return cleanFirestorePayload({
    studentUid: validUid,
    slug: (data.slug || validUid).trim().toLowerCase().replace(/[^a-z0-9-_]/g, ''),
    tagline: normalizeText(data.tagline || '').slice(0, 160),
    isPublic: data.isPublic !== undefined ? Boolean(data.isPublic) : true,
    featuredProjectIds: sanitizeStringArray(data.featuredProjectIds, 100, 20),
    theme: ['default', 'minimal', 'academic', 'developer'].includes(data.theme)
      ? data.theme
      : 'default',
    schemaVersion: SCHEMA_VERSION,
    createdAt: data.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const createPortfolioProjectModel = (studentUid, data = {}) => {
  const validUid = assertUid(studentUid);
  return cleanFirestorePayload({
    studentUid: validUid,
    collabProjectId: data.collabProjectId || null,
    title: normalizeText(data.title || 'Untitled Project'),
    summary: (data.summary || data.description || '').trim().slice(0, 1000),
    role: normalizeText(data.role || ''),
    techStack: sanitizeStringArray(data.techStack || data.skills, 40, 25),
    repoUrl: normalizeUrl(data.repoUrl || ''),
    liveUrl: normalizeUrl(data.liveUrl || ''),
    mediaUrls: Array.isArray(data.mediaUrls)
      ? data.mediaUrls.map((u) => normalizeUrl(u)).filter(Boolean)
      : [],
    highlights: sanitizeStringArray(data.highlights, 200, 10),
    startDate: data.startDate || null,
    endDate: data.endDate || null,
    isFeatured: Boolean(data.isFeatured),
    schemaVersion: SCHEMA_VERSION,
    createdAt: data.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

// ============================================================================
// 4. OPPORTUNITY (`opportunities/{id}`) & SAVED OPPORTUNITY (`saved_opportunities/{uid}_{oppId}`)
// ============================================================================
export const createOpportunityModel = (orgUid, data = {}) => {
  const validOrgUid = assertUid(orgUid, 'Organization UID');
  return cleanFirestorePayload({
    orgUid: validOrgUid,
    orgName: normalizeText(data.orgName || data.organization || ''),
    title: normalizeText(data.title || 'Untitled Opportunity'),
    type: ['internship', 'research', 'hackathon', 'fellowship', 'part_time', 'volunteer'].includes(
      data.type
    )
      ? data.type
      : 'internship',
    description: (data.description || '').trim(),
    requiredSkills: sanitizeStringArray(data.requiredSkills, 40, 25),
    domains: sanitizeStringArray(data.domains, 60, 15),
    locationType: ['remote', 'onsite', 'hybrid'].includes(data.locationType)
      ? data.locationType
      : 'remote',
    location: normalizeText(data.location || ''),
    stipend: normalizeText(data.stipend || ''),
    applyUrl: normalizeUrl(data.applyUrl || ''),
    deadline: data.deadline || null,
    isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
    schemaVersion: SCHEMA_VERSION,
    createdAt: data.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const createSavedOpportunityModel = (studentUid, opportunityId, data = {}) => {
  const validUid = assertUid(studentUid);
  const validOppId = assertUid(opportunityId, 'Opportunity ID');
  return cleanFirestorePayload({
    id: DOC_IDS.savedOpportunity(validUid, validOppId),
    studentUid: validUid,
    opportunityId: validOppId,
    title: normalizeText(data.title || ''),
    organization: normalizeText(data.organization || data.orgName || ''),
    status: ['saved', 'applied', 'interviewing', 'offered', 'archived'].includes(data.status)
      ? data.status
      : 'saved',
    notes: (data.notes || '').trim().slice(0, 500),
    schemaVersion: SCHEMA_VERSION,
    savedAt: data.savedAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

// ============================================================================
// 5. COLLABORATION PROJECT (`studentProjects/{id}`) & PROJECT TASKS (`project_tasks/{id}`)
// ============================================================================
export const createCollabProjectModel = (ownerUid, data = {}) => {
  const validOwnerUid = assertUid(ownerUid, 'Owner UID');
  const members = Array.from(
    new Set([validOwnerUid, ...(Array.isArray(data.members) ? data.members : [])])
  );
  return cleanFirestorePayload({
    ownerId: validOwnerUid,
    ownerUid: validOwnerUid,
    ownerName: normalizeText(data.ownerName || 'Student'),
    teamId: data.teamId || null,
    title: normalizeText(data.title || 'Untitled Project'),
    description: (data.description || '').trim(),
    domain: normalizeText(data.domain || 'Software Development'),
    status: data.status || 'Recruiting',
    skillsNeeded: sanitizeStringArray(data.skillsNeeded || data.requiredSkills || data.tags, 40, 25),
    openRoles: Number(data.openRoles) > 0 ? Number(data.openRoles) : 1,
    repoUrl: normalizeUrl(data.repoUrl || ''),
    members,
    schemaVersion: SCHEMA_VERSION,
    createdAt: data.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const createProjectTaskModel = (projectId, creatorUid, data = {}) => {
  const validProjectId = assertUid(projectId, 'Project ID');
  const validCreatorUid = assertUid(creatorUid, 'Creator UID');
  return cleanFirestorePayload({
    projectId: validProjectId,
    createdByUid: validCreatorUid,
    assigneeUid: data.assigneeUid || null,
    title: normalizeText(data.title || 'Untitled Task'),
    description: (data.description || '').trim(),
    status: ['todo', 'in_progress', 'review', 'done'].includes(data.status)
      ? data.status
      : 'todo',
    priority: ['low', 'medium', 'high', 'urgent'].includes(data.priority)
      ? data.priority
      : 'medium',
    labels: sanitizeStringArray(data.labels, 30, 10),
    dueDate: data.dueDate || null,
    schemaVersion: SCHEMA_VERSION,
    createdAt: data.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

// ============================================================================
// 6. TEAM (`studentTeams/{id}`) & TEAM MEMBERSHIP (`team_memberships/{teamId}_{uid}`)
// ============================================================================
export const createTeamModel = (leadUid, data = {}) => {
  const validLeadUid = assertUid(leadUid, 'Team Lead UID');
  const memberIds = Array.from(
    new Set([validLeadUid, ...(Array.isArray(data.memberIds) ? data.memberIds : [])])
  );
  return cleanFirestorePayload({
    leadUid: validLeadUid,
    projectId: data.projectId || null,
    name: normalizeText(data.name || 'Unnamed Team'),
    description: (data.description || '').trim(),
    memberIds,
    maxMembers: Math.min(20, Math.max(2, Number(data.maxMembers) || 6)),
    memberCount: memberIds.length,
    charter: data.charter || null,
    schemaVersion: SCHEMA_VERSION,
    createdAt: data.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const createTeamMembershipModel = (teamId, studentUid, data = {}) => {
  const validTeamId = assertUid(teamId, 'Team ID');
  const validUid = assertUid(studentUid);
  return cleanFirestorePayload({
    id: DOC_IDS.teamMembership(validTeamId, validUid),
    teamId: validTeamId,
    studentUid: validUid,
    role: ['lead', 'co_lead', 'member', 'mentor'].includes(data.role) ? data.role : 'member',
    title: normalizeText(data.title || ''),
    status: ['active', 'inactive', 'left'].includes(data.status) ? data.status : 'active',
    schemaVersion: SCHEMA_VERSION,
    joinedAt: data.joinedAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

// ============================================================================
// 7. INVITATION (`teamInvites/{id}`)
// ============================================================================
export const createInvitationModel = (senderUid, recipientUid, data = {}) => {
  const validSender = assertUid(senderUid, 'Sender UID');
  const validRecipient = assertUid(recipientUid, 'Recipient UID');
  if (validSender === validRecipient) {
    throw new Error('Cannot send an invitation to yourself.');
  }

  return cleanFirestorePayload({
    fromUid: validSender,
    senderUid: validSender,
    fromName: normalizeText(data.fromName || 'Student'),
    toUid: validRecipient,
    recipientUid: validRecipient,
    toEmail: (data.toEmail || '').trim().toLowerCase(),
    toName: normalizeText(data.toName || data.toEmail || 'Collaborator'),
    targetType: ['team', 'project'].includes(data.targetType) ? data.targetType : 'team',
    targetId: data.targetId || '',
    teamName: normalizeText(data.teamName || data.targetTitle || 'Project Team'),
    role: normalizeText(data.role || data.proposedRole || 'Contributor'),
    message: (data.message || '').trim().slice(0, 500),
    status: ['pending', 'accepted', 'declined', 'revoked'].includes(data.status)
      ? data.status
      : 'pending',
    schemaVersion: SCHEMA_VERSION,
    createdAt: data.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

// ============================================================================
// 8. NOTIFICATION (`notifications/{id}`) & USER SETTINGS (`user_settings/{uid}`)
// ============================================================================
export const createNotificationModel = (recipientUid, data = {}) => {
  const validRecipient = assertUid(recipientUid, 'Recipient UID');
  return cleanFirestorePayload({
    recipientUid: validRecipient,
    actorUid: data.actorUid || null,
    type: [
      'invitation',
      'invitation_accepted',
      'task_assigned',
      'team_update',
      'opportunity_match',
      'system',
    ].includes(data.type)
      ? data.type
      : 'system',
    title: normalizeText(data.title || 'Notification'),
    body: (data.body || '').trim(),
    link: (data.link || '').trim(),
    isRead: Boolean(data.isRead),
    schemaVersion: SCHEMA_VERSION,
    createdAt: data.createdAt || serverTimestamp(),
  });
};

export const createUserSettingsModel = (uid, data = {}) => {
  const validUid = assertUid(uid);
  return cleanFirestorePayload({
    uid: validUid,
    emailNotifications:
      data.emailNotifications !== undefined ? Boolean(data.emailNotifications) : true,
    inAppNotifications:
      data.inAppNotifications !== undefined ? Boolean(data.inAppNotifications) : true,
    profileVisibility: ['public', 'edu_only', 'private'].includes(data.profileVisibility)
      ? data.profileVisibility
      : 'edu_only',
    openToCollaborate:
      data.openToCollaborate !== undefined ? Boolean(data.openToCollaborate) : true,
    showEmailOnPortfolio: Boolean(data.showEmailOnPortfolio),
    themePreference: ['light', 'dark', 'system'].includes(data.themePreference)
      ? data.themePreference
      : 'system',
    schemaVersion: SCHEMA_VERSION,
    updatedAt: serverTimestamp(),
  });
};