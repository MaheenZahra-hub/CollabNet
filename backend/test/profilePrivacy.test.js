import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAccessStudentProfile,
  sanitizeStudentProfileForViewer,
} from '../src/utils/profilePrivacy.js';

const profile = (privacy = {}) => ({
  uid: 'student-owner',
  role: 'student',
  fullName: 'Student Owner',
  email: 'owner@university.edu',
  phone: '+10000000000',
  alternateEmail: 'private@example.com',
  university: 'Example University',
  skills: ['JavaScript'],
  privacy,
});

test('profile visibility policy permits owners and respects private profiles', () => {
  const privateProfile = profile({ profileVisibility: 'private' });

  assert.equal(canAccessStudentProfile(privateProfile, { uid: 'student-owner' }), true);
  assert.equal(canAccessStudentProfile(privateProfile, { uid: 'another-student', role: 'student' }), false);
});

test('education-only profiles are visible only to verified university students', () => {
  const educationOnlyProfile = profile({ profileVisibility: 'edu_only' });

  assert.equal(
    canAccessStudentProfile(educationOnlyProfile, {
      uid: 'peer-student',
      role: 'student',
      email: 'peer@university.edu',
    }),
    true,
  );
  assert.equal(
    canAccessStudentProfile(educationOnlyProfile, {
      uid: 'organization-user',
      role: 'organization',
      email: 'org@example.com',
    }),
    false,
  );
});

test('public profiles remain API-readable without exposing contact fields by default', () => {
  const publicProfile = profile({
    profileVisibility: 'public',
    showContactInfo: false,
    showSocialLinks: false,
  });
  const viewer = { uid: 'peer-student', role: 'student', email: 'peer@example.com' };
  const sanitized = sanitizeStudentProfileForViewer(publicProfile, viewer);

  assert.equal(canAccessStudentProfile(publicProfile, viewer), true);
  assert.equal(sanitized.email, undefined);
  assert.equal(sanitized.phone, undefined);
  assert.equal(sanitized.alternateEmail, undefined);
  assert.equal(sanitized.links, undefined);
});
