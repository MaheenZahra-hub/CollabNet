import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrganizationEventPayload,
  isOpportunityExpired,
  isOpportunityOpen,
} from '../src/utils/organizationEvent.js';

const publishableOpportunity = {
  title: 'Student research placement',
  description: 'Join a supervised research project this summer.',
  category: 'Research',
  type: 'research',
  startDate: '2099-08-20T09:00:00.000Z',
  endDate: '2099-08-25T17:00:00.000Z',
  applicationDeadline: '2099-08-10T09:00:00.000Z',
  applicationMethod: 'external',
  applicationUrl: 'https://example.org/apply',
  status: 'published',
};

test('allows incomplete drafts and normalizes legacy aliases', () => {
  const payload = buildOrganizationEventPayload({
    title: 'A draft',
    skills: ['Research', 'Writing'],
    eventDate: '2099-08-20T09:00',
    deadline: '2099-08-10T09:00',
    status: 'draft',
  });

  assert.equal(payload.status, 'draft');
  assert.equal(payload.skills, payload.requiredSkills);
  assert.deepEqual(payload.requiredSkills, ['Research', 'Writing']);
  assert.equal(payload.startDate, payload.eventDate);
  assert.equal(payload.applicationDeadline, payload.deadline);
  assert.equal(payload.description, '');
});

test('accepts complete publish data and retains opportunity metadata', () => {
  const payload = buildOrganizationEventPayload({
    ...publishableOpportunity,
    eligibility: 'Undergraduate students',
    eligibleUniversities: ['Example University'],
    requiredSkills: ['Research'],
    preferredSkills: ['Writing'],
    locationType: 'hybrid',
    location: 'Toronto',
    participantLimit: '12',
    contactEmail: 'contact@example.org',
    bannerUrl: 'https://example.org/banner.jpg',
  });

  assert.equal(payload.status, 'published');
  assert.equal(payload.type, 'research');
  assert.equal(payload.participantLimit, 12);
  assert.deepEqual(payload.eligibleUniversities, ['Example University']);
  assert.deepEqual(payload.preferredSkills, ['Writing']);
  assert.equal(payload.contactEmail, 'contact@example.org');
});

test('rejects invalid publication dates and missing external links', () => {
  assert.throws(
    () => buildOrganizationEventPayload({
      ...publishableOpportunity,
      endDate: '2099-08-19T09:00:00.000Z',
      applicationDeadline: '2099-08-21T09:00:00.000Z',
      applicationUrl: '',
    }),
    (error) => {
      assert.ok(error.validationErrors.includes('End date must be on or after the start date.'));
      assert.ok(error.validationErrors.includes('Application deadline must be on or before the start date.'));
      assert.ok(error.validationErrors.includes('Application URL is required for external applications.'));
      return true;
    },
  );
});

test('does not publish internal applications without persistent intake', () => {
  assert.throws(
    () => buildOrganizationEventPayload({
      ...publishableOpportunity,
      applicationMethod: 'internal',
    }),
    (error) => error.validationErrors.some((message) => message.includes('persistent application records')),
  );
});

test('requires a deadline and physical location details for publication', () => {
  assert.throws(
    () => buildOrganizationEventPayload({
      ...publishableOpportunity,
      applicationDeadline: '',
      locationType: 'onsite',
      location: '',
    }),
    (error) => {
      assert.ok(error.validationErrors.includes('Application deadline is required to publish.'));
      assert.ok(error.validationErrors.includes('Location is required for on-site or hybrid opportunities.'));
      return true;
    },
  );
});

test('allows an expired opportunity to be saved as a draft but not republished', () => {
  const pastDeadlineOpportunity = {
    ...publishableOpportunity,
    applicationDeadline: '2020-08-10T09:00:00.000Z',
  };

  assert.equal(buildOrganizationEventPayload({
    ...pastDeadlineOpportunity,
    status: 'draft',
  }).status, 'draft');
  assert.throws(
    () => buildOrganizationEventPayload(pastDeadlineOpportunity),
    (error) => error.validationErrors.includes('An opportunity with a past application deadline cannot be published.'),
  );
});

test('deadline determines expired and open status consistently', () => {
  const now = new Date('2025-01-01T00:00:00.000Z');
  const event = { status: 'published', applicationDeadline: '2024-12-31T23:59:59.000Z' };

  assert.equal(isOpportunityExpired(event, now), true);
  assert.equal(isOpportunityOpen(event, now), false);
  assert.equal(isOpportunityOpen({ ...event, applicationDeadline: '2025-01-01T00:00:01.000Z' }, now), true);
  assert.equal(isOpportunityOpen({ ...event, status: 'closed' }, now), false);
  assert.equal(isOpportunityExpired({ eventDate: '2024-12-31T23:59:59.000Z' }, now), true);
});
