import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeNotificationLink,
  normalizeCategoryPreferences,
  createNotificationSafe,
} from '../src/services/notificationService.js';

test('sanitizeNotificationLink allows safe internal paths', () => {
  assert.equal(sanitizeNotificationLink('/student/teams'), '/student/teams');
  assert.equal(
    sanitizeNotificationLink('  /student/opportunities/abc123  '),
    '/student/opportunities/abc123'
  );
});

test('sanitizeNotificationLink blocks external, protocol-relative, and script links', () => {
  assert.equal(sanitizeNotificationLink('https://evil.example.com'), '/student/notifications');
  assert.equal(sanitizeNotificationLink('//evil.example.com'), '/student/notifications');
  assert.equal(sanitizeNotificationLink('javascript:alert(1)'), '/student/notifications');
  assert.equal(sanitizeNotificationLink(''), '/student/notifications');
  assert.equal(sanitizeNotificationLink(null), '/student/notifications');
});

test('normalizeCategoryPreferences defaults all categories to true and respects overrides', () => {
  const defaults = normalizeCategoryPreferences({});
  assert.deepEqual(defaults, {
    teamInvites: true,
    projectUpdates: true,
    roadmapReminders: true,
    opportunityDeadlines: true,
    accountUpdates: true,
  });

  const custom = normalizeCategoryPreferences({
    notificationPreferences: {
      teamInvites: false,
      roadmapReminders: false,
    },
  });
  assert.equal(custom.teamInvites, false);
  assert.equal(custom.roadmapReminders, false);
  assert.equal(custom.projectUpdates, true);
  assert.equal(custom.opportunityDeadlines, true);
  assert.equal(custom.accountUpdates, true);
});

test('createNotificationSafe returns null and does not throw on missing required fields', async () => {
  const result = await createNotificationSafe({ recipientUid: '', type: 'team_invite' });
  assert.equal(result, null);
});