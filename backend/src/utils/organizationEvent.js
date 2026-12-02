const editableStatuses = ['draft', 'published', 'active', 'closed', 'archived'];
const applicationMethods = ['internal', 'external'];
const locationTypes = ['remote', 'onsite', 'hybrid'];
const opportunityTypes = [
  'event',
  'opportunity',
  'internship',
  'research',
  'hackathon',
  'fellowship',
  'part_time',
  'volunteer',
];

const normalizeText = (value) => (typeof value === 'string' ? value.trim() : '');

const addTextField = (body, field, label, maxLength, errors) => {
  const value = body[field] == null ? '' : body[field];
  if (typeof value !== 'string') {
    errors.push(`${label} must be text.`);
    return '';
  }
  const normalized = value.trim();
  if (normalized.length > maxLength) {
    errors.push(`${label} must be ${maxLength} characters or fewer.`);
  }
  return normalized;
};

const normalizeList = (value, label, errors, maxItems = 25, maxLength = 80) => {
  if (value === undefined || value === null || value === '') return [];
  if (!Array.isArray(value)) {
    errors.push(`${label} must be provided as a list.`);
    return [];
  }
  const items = value.map((item) => normalizeText(item));
  if (items.some((item) => !item)) errors.push(`${label} cannot contain empty values.`);
  if (items.length > maxItems) errors.push(`${label} cannot contain more than ${maxItems} values.`);
  if (items.some((item) => item.length > maxLength)) {
    errors.push(`Each ${label.toLowerCase()} value must be ${maxLength} characters or fewer.`);
  }
  const unique = [...new Set(items.filter(Boolean))];
  if (unique.length !== items.length) errors.push(`${label} must contain unique values.`);
  return unique.slice(0, maxItems);
};

const normalizeDate = (value, label, errors) => {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' && !(value instanceof Date)) {
    errors.push(`${label} must be a valid date.`);
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    errors.push(`${label} must be a valid date.`);
    return null;
  }
  return date.toISOString();
};

export const isHttpUrl = (value) => {
  if (!value) return true;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol);
  } catch {
    return false;
  }
};

export function buildOrganizationEventPayload(body = {}) {
  const errors = [];
  const status = body.status === undefined ? 'draft' : normalizeText(body.status).toLowerCase();
  if (!editableStatuses.includes(status)) {
    errors.push('Status must be draft, published, active, closed, or archived.');
  }

  const title = addTextField(body, 'title', 'Title', 120, errors);
  const description = addTextField(body, 'description', 'Description', 3000, errors);
  const category = addTextField(body, 'category', 'Category', 60, errors);
  const type = body.type === undefined ? 'opportunity' : normalizeText(body.type).toLowerCase();
  if (!opportunityTypes.includes(type)) {
    errors.push('Type must be a supported event or opportunity type.');
  }

  const requiredSkills = normalizeList(
    body.requiredSkills === undefined ? body.skills : body.requiredSkills,
    'Required skills',
    errors,
    25,
    40,
  );
  const preferredSkills = normalizeList(body.preferredSkills, 'Preferred skills', errors);
  const eligibleUniversities = normalizeList(
    body.eligibleUniversities,
    'Eligible universities',
    errors,
  );
  const eligibility = addTextField(body, 'eligibility', 'Eligibility', 1500, errors);
  const locationType = body.locationType === undefined
    ? 'remote'
    : normalizeText(body.locationType).toLowerCase();
  if (!locationTypes.includes(locationType)) {
    errors.push('Location type must be remote, onsite, or hybrid.');
  }
  const location = addTextField(body, 'location', 'Location', 200, errors);
  const startDate = normalizeDate(body.startDate || body.eventDate, 'Start date', errors);
  const endDate = normalizeDate(body.endDate, 'End date', errors);
  const applicationDeadline = normalizeDate(
    body.applicationDeadline || body.deadline,
    'Application deadline',
    errors,
  );
  const participantLimitInput = body.participantLimit ?? body.seats;
  let participantLimit = null;
  if (participantLimitInput !== undefined && participantLimitInput !== null && participantLimitInput !== '') {
    participantLimit = Number(participantLimitInput);
    if (!Number.isSafeInteger(participantLimit) || participantLimit < 1 || participantLimit > 100000) {
      errors.push('Participant limit must be a whole number between 1 and 100000.');
      participantLimit = null;
    }
  }

  const applicationMethod = body.applicationMethod === undefined
    ? 'external'
    : normalizeText(body.applicationMethod).toLowerCase();
  if (!applicationMethods.includes(applicationMethod)) {
    errors.push('Application method must be internal or external.');
  }
  const applicationUrl = addTextField(
    { applicationUrl: body.applicationUrl ?? body.applyUrl },
    'applicationUrl',
    'Application URL',
    2048,
    errors,
  );
  if (!isHttpUrl(applicationUrl)) errors.push('Application URL must use http or https.');

  const contactName = addTextField(body, 'contactName', 'Contact name', 100, errors);
  const contactEmail = addTextField(body, 'contactEmail', 'Contact email', 254, errors).toLowerCase();
  if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    errors.push('Contact email must be valid.');
  }
  const contactPhone = addTextField(body, 'contactPhone', 'Contact phone', 40, errors);
  const bannerUrl = addTextField(body, 'bannerUrl', 'Banner URL', 2048, errors);
  if (!isHttpUrl(bannerUrl)) errors.push('Banner URL must use http or https.');

  const parsedStart = startDate ? new Date(startDate).getTime() : null;
  const parsedEnd = endDate ? new Date(endDate).getTime() : null;
  const parsedDeadline = applicationDeadline ? new Date(applicationDeadline).getTime() : null;
  if (parsedStart !== null && parsedEnd !== null && parsedEnd < parsedStart) {
    errors.push('End date must be on or after the start date.');
  }
  if (parsedDeadline !== null && parsedStart !== null && parsedDeadline > parsedStart) {
    errors.push('Application deadline must be on or before the start date.');
  }

  if (['published', 'active'].includes(status)) {
    if (title.length < 3) errors.push('Title must be at least 3 characters to publish.');
    if (description.length < 10) errors.push('Description must be at least 10 characters to publish.');
    if (!category) errors.push('Category is required to publish.');
    if (!startDate) errors.push('Start date is required to publish.');
    if (!applicationDeadline) errors.push('Application deadline is required to publish.');
    if (['onsite', 'hybrid'].includes(locationType) && !location) {
      errors.push('Location is required for on-site or hybrid opportunities.');
    }
    if (parsedDeadline !== null && parsedDeadline <= Date.now()) {
      errors.push('An opportunity with a past application deadline cannot be published.');
    }
    if (applicationMethod === 'external' && !applicationUrl) {
      errors.push('Application URL is required for external applications.');
    }
    if (applicationMethod === 'internal') {
      errors.push('Internal applications are unavailable until persistent application records are supported.');
    }
  }

  if (errors.length) {
    const error = new Error('Validation failed');
    error.validationErrors = errors;
    throw error;
  }

  return {
    title,
    type,
    description,
    category,
    eligibility,
    eligibleUniversities,
    requiredSkills,
    skills: requiredSkills,
    preferredSkills,
    locationType,
    location,
    startDate,
    eventDate: startDate,
    endDate,
    applicationDeadline,
    deadline: applicationDeadline,
    participantLimit,
    applicationMethod,
    applicationUrl: applicationUrl || null,
    contactName,
    contactEmail,
    contactPhone,
    bannerUrl: bannerUrl || null,
    status,
  };
}

export function getOpportunityDeadline(event) {
  const value = event?.applicationDeadline
    || event?.deadline
    || event?.startDate
    || event?.eventDate;
  if (value && typeof value.toDate === 'function') return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === 'string' && value.trim()) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

export function isOpportunityExpired(event, now = new Date()) {
  const deadline = getOpportunityDeadline(event);
  return Boolean(deadline && deadline.getTime() <= now.getTime());
}

export function isOpportunityOpen(event, now = new Date()) {
  return ['published', 'active'].includes(event?.status) && !isOpportunityExpired(event, now);
}
