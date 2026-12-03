import test from 'node:test';
import assert from 'node:assert/strict';
import { hasRequestChangesReason } from '../src/utils/organizationActionValidation.js';

test('requires a non-empty reason for request-changes decisions', () => {
  for (const reason of [undefined, null, '', '   ', '\n\t']) {
    assert.equal(hasRequestChangesReason(reason), false);
  }

  assert.equal(hasRequestChangesReason('Add the contact person role.'), true);
  assert.equal(hasRequestChangesReason('  Explain the missing evidence.  '), true);
});
