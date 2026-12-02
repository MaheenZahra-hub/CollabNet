import test from 'node:test';
import assert from 'node:assert/strict';
import { isOrganizationApproved } from '../src/utils/organizationApproval.js';

test('rejects conflicting profile statuses in either field order', () => {
  assert.equal(
    isOrganizationApproved({ status: 'approved' }, {
      verificationStatus: 'approved',
      status: 'suspended',
    }),
    false,
  );
  assert.equal(
    isOrganizationApproved({ status: 'approved' }, {
      verificationStatus: 'suspended',
      status: 'approved',
    }),
    false,
  );
});

test('rejects an approved application when the profile is suspended', () => {
  assert.equal(
    isOrganizationApproved({ status: 'approved' }, {
      verificationStatus: 'suspended',
      status: 'suspended',
    }),
    false,
  );
});

test('rejects a suspended application even when the profile is approved', () => {
  assert.equal(
    isOrganizationApproved({ status: 'suspended' }, {
      verificationStatus: 'approved',
      status: 'approved',
    }),
    false,
  );
});

test('allows an approved organization with no non-approved status', () => {
  assert.equal(
    isOrganizationApproved({ status: 'approved' }, {
      verificationStatus: 'approved',
      status: 'approved',
    }),
    true,
  );
  assert.equal(
    isOrganizationApproved(null, { verificationStatus: 'verified' }),
    true,
  );
});

test('rejects a disabled Auth account even when organization statuses are approved', () => {
  assert.equal(
    isOrganizationApproved(
      { status: 'approved' },
      { verificationStatus: 'approved', status: 'approved' },
      true,
    ),
    false,
  );
});

test('does not use profile approval to override an existing unapproved application', () => {
  assert.equal(
    isOrganizationApproved({ status: 'pending' }, {
      verificationStatus: 'approved',
      status: 'approved',
    }),
    false,
  );
  assert.equal(isOrganizationApproved({}, { status: 'approved' }), false);
});
