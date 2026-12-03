import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrganizationApplicationView,
  canSubmitOrganizationApplication,
  persistOrganizationApplication,
} from '../src/utils/organizationApplication.js';

const createFirestoreStub = (seed = {}, { beforeFirstCommit } = {}) => {
  const records = new Map(
    Object.entries(seed).map(([collection, documents]) => [
      collection,
      new Map(Object.entries(documents)),
    ]),
  );
  const versions = new Map();
  let transactionAttempts = 0;
  let beforeCommitCalled = false;
  const keyFor = (reference) => `${reference.collectionName}/${reference.id}`;
  const versionFor = (reference) => versions.get(keyFor(reference)) || 0;
  const bumpVersion = (reference) => {
    const key = typeof reference === 'string' ? reference : keyFor(reference);
    versions.set(key, (versions.get(key) || 0) + 1);
  };
  const collection = (name) => {
    if (!records.has(name)) records.set(name, new Map());
    return {
      doc: (uid) => ({
        collectionName: name,
        id: uid,
      }),
    };
  };
  const db = {
    collection,
    runTransaction: async (operation) => {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        transactionAttempts += 1;
        const reads = new Map();
        const writes = [];
        let writeStarted = false;
        const transaction = {
          get: async (reference) => {
            assert.equal(writeStarted, false, 'transaction reads must precede writes');
            reads.set(keyFor(reference), versionFor(reference));
            const value = records.get(reference.collectionName)?.get(reference.id);
            return { exists: value !== undefined, data: () => value };
          },
          set: (reference, value, options = {}) => {
            writeStarted = true;
            writes.push({ reference, value, options });
          },
        };
        const result = await operation(transaction);

        if (!beforeCommitCalled && beforeFirstCommit) {
          beforeCommitCalled = true;
          await beforeFirstCommit({ records, bumpVersion });
        }

        const conflicted = [...reads].some(
          ([key, version]) => (versions.get(key) || 0) !== version,
        );
        if (conflicted) continue;

        for (const { reference, value, options } of writes) {
          const documents = records.get(reference.collectionName);
          const previous = documents.get(reference.id) || {};
          documents.set(
            reference.id,
            options.merge ? { ...previous, ...value } : value,
          );
          bumpVersion(reference);
        }
        return result;
      }

      throw new Error('Transaction retry limit exceeded.');
    },
  };
  return {
    db,
    read: (name, uid) => records.get(name)?.get(uid),
    get transactionAttempts() {
      return transactionAttempts;
    },
  };
};

test('allows an account without an application to recover and submit', () => {
  assert.equal(canSubmitOrganizationApplication(null), true);
  assert.deepEqual(buildOrganizationApplicationView(null, null), {
    hasApplication: false,
    status: 'not_submitted',
    profile: null,
    changesRequestedReason: null,
    decisionReason: null,
  });
});

test('persists a new application under the authenticated UID with pending timestamps', async () => {
  const { db, read } = createFirestoreStub();
  const timestamp = new Date('2026-12-03T00:00:00.000Z');
  const profile = { organizationName: 'New Organization' };

  const result = await persistOrganizationApplication({
    db,
    uid: 'firebase-uid',
    profile,
    serverTimestamp: timestamp,
  });

  assert.deepEqual(result, { submitted: true, created: true });
  assert.deepEqual(read('organizationApplications', 'firebase-uid'), {
    uid: 'firebase-uid',
    profile,
    status: 'pending',
    updatedAt: timestamp,
    submittedAt: timestamp,
    changesRequestedReason: null,
    decisionReason: null,
  });
});

test('recovers an existing non-approved profile without creating another profile document', async () => {
  const originalProfile = {
    organizationName: 'Legacy Organization',
    status: 'draft',
  };
  const { db, read } = createFirestoreStub({
    organizations: { 'firebase-uid': originalProfile },
  });
  const timestamp = new Date('2026-12-03T00:00:00.000Z');

  const result = await persistOrganizationApplication({
    db,
    uid: 'firebase-uid',
    profile: { organizationName: 'Updated Organization' },
    serverTimestamp: timestamp,
  });

  assert.deepEqual(result, { submitted: true, created: true });
  assert.deepEqual(read('organizations', 'firebase-uid'), {
    ...originalProfile,
    status: 'pending',
    verificationStatus: 'pending',
    updatedAt: timestamp,
  });
  assert.equal(read('organizationApplications', 'firebase-uid').uid, 'firebase-uid');
});

test('recovers a legacy pending profile without creating another profile document', async () => {
  const originalProfile = {
    organizationName: 'Legacy Pending Organization',
    status: 'pending',
  };
  const { db, read } = createFirestoreStub({
    organizations: { 'firebase-uid': originalProfile },
  });
  const timestamp = new Date('2026-12-03T00:00:00.000Z');

  const result = await persistOrganizationApplication({
    db,
    uid: 'firebase-uid',
    profile: { organizationName: 'Updated Organization' },
    serverTimestamp: timestamp,
  });

  assert.deepEqual(result, { submitted: true, created: true });
  assert.deepEqual(read('organizations', 'firebase-uid'), {
    ...originalProfile,
    status: 'pending',
    verificationStatus: 'pending',
    updatedAt: timestamp,
  });
  assert.equal(read('organizationApplications', 'firebase-uid').uid, 'firebase-uid');
});

test('does not reset rejected, suspended, disabled, or unknown legacy profiles', async () => {
  for (const status of ['rejected', 'suspended', 'disabled', 'active']) {
    const originalProfile = {
      organizationName: 'Existing Organization',
      status,
    };
    const firestore = createFirestoreStub({
      organizations: { 'firebase-uid': originalProfile },
    });

    const result = await persistOrganizationApplication({
      db: firestore.db,
      uid: 'firebase-uid',
      profile: { organizationName: 'Replacement Organization' },
      serverTimestamp: new Date('2026-12-03T00:00:00.000Z'),
    });

    assert.deepEqual(result, {
      submitted: false,
      created: false,
      reason: 'terminal_legacy_profile',
    });
    assert.deepEqual(firestore.read('organizations', 'firebase-uid'), originalProfile);
    assert.equal(firestore.read('organizationApplications', 'firebase-uid'), undefined);
    assert.equal(firestore.transactionAttempts, 1);
  }
});

test('does not submit for a disabled Firebase account', async () => {
  const firestore = createFirestoreStub();

  const result = await persistOrganizationApplication({
    db: firestore.db,
    uid: 'firebase-uid',
    profile: { organizationName: 'Disabled Organization' },
    serverTimestamp: new Date('2026-12-03T00:00:00.000Z'),
    accountDisabled: true,
  });

  assert.deepEqual(result, {
    submitted: false,
    created: false,
    reason: 'disabled_account',
  });
  assert.equal(firestore.read('organizations', 'firebase-uid'), undefined);
  assert.equal(firestore.read('organizationApplications', 'firebase-uid'), undefined);
});

test('preserves approved and verified legacy profiles with no application', async () => {
  for (const statusField of ['status', 'verificationStatus']) {
    for (const status of ['approved', 'verified']) {
      const originalProfile = {
        organizationName: 'Existing Organization',
        [statusField]: status,
      };
      const firestore = createFirestoreStub({
        organizations: { 'firebase-uid': originalProfile },
      });

      const result = await persistOrganizationApplication({
        db: firestore.db,
        uid: 'firebase-uid',
        profile: { organizationName: 'Replacement Organization' },
        serverTimestamp: new Date('2026-12-03T00:00:00.000Z'),
      });

      assert.deepEqual(result, {
        submitted: false,
        created: false,
        reason: 'approved_legacy_profile',
      });
      assert.deepEqual(firestore.read('organizations', 'firebase-uid'), originalProfile);
      assert.equal(firestore.read('organizationApplications', 'firebase-uid'), undefined);
      assert.equal(firestore.transactionAttempts, 1);
    }
  }
});

test('does not overwrite an application that is already pending', async () => {
  const original = {
    status: 'pending',
    profile: { organizationName: 'Pending Organization' },
    submittedAt: 'original-submission',
  };
  const { db, read } = createFirestoreStub({
    organizationApplications: { 'firebase-uid': original },
  });

  const result = await persistOrganizationApplication({
    db,
    uid: 'firebase-uid',
    profile: { organizationName: 'Replacement Organization' },
    serverTimestamp: new Date('2026-12-03T00:00:00.000Z'),
  });

  assert.deepEqual(result, {
    submitted: false,
    created: false,
    reason: 'pending_application',
  });
  assert.deepEqual(read('organizationApplications', 'firebase-uid'), original);
});

test('prevents a second application after an administrator decision', async () => {
  const original = {
    status: 'approved',
    profile: { organizationName: 'Existing Organization' },
  };
  const { db, read } = createFirestoreStub({
    organizationApplications: { 'firebase-uid': original },
  });

  const result = await persistOrganizationApplication({
    db,
    uid: 'firebase-uid',
    profile: { organizationName: 'Duplicate Organization' },
    serverTimestamp: new Date('2026-12-03T00:00:00.000Z'),
  });

  assert.deepEqual(result, {
    submitted: false,
    created: false,
    reason: 'processed_application',
  });
  assert.deepEqual(read('organizationApplications', 'firebase-uid'), original);
});

test('does not overwrite a rejected application', async () => {
  const original = {
    status: 'rejected',
    profile: { organizationName: 'Rejected Organization' },
    decisionHistory: [{ action: 'rejected' }],
  };
  const { db, read } = createFirestoreStub({
    organizationApplications: { 'firebase-uid': original },
  });

  const result = await persistOrganizationApplication({
    db,
    uid: 'firebase-uid',
    profile: { organizationName: 'Replacement Organization' },
    serverTimestamp: new Date('2026-12-03T00:00:00.000Z'),
  });

  assert.deepEqual(result, {
    submitted: false,
    created: false,
    reason: 'processed_application',
  });
  assert.deepEqual(read('organizationApplications', 'firebase-uid'), original);
});

test('resubmits a changes-requested application and preserves its history', async () => {
  const history = [{ action: 'changes_requested' }];
  const { db, read } = createFirestoreStub({
    organizationApplications: {
      'firebase-uid': {
        status: 'needs_changes',
        decisionHistory: history,
        changesRequestedReason: 'Add contact role.',
      },
    },
  });
  const timestamp = new Date('2026-12-03T00:00:00.000Z');

  const result = await persistOrganizationApplication({
    db,
    uid: 'firebase-uid',
    profile: { organizationName: 'Updated Organization' },
    serverTimestamp: timestamp,
  });

  assert.deepEqual(result, { submitted: true, created: false });
  assert.deepEqual(read('organizationApplications', 'firebase-uid'), {
    status: 'pending',
    decisionHistory: history,
    changesRequestedReason: null,
    uid: 'firebase-uid',
    profile: { organizationName: 'Updated Organization' },
    updatedAt: timestamp,
    decisionReason: null,
    lastResubmittedAt: timestamp,
  });
});

test('retries when an administrator decision conflicts with a resubmission', async () => {
  const originalApplication = {
    status: 'needs_changes',
    profile: { organizationName: 'Existing Organization' },
    decisionHistory: [{ action: 'changes_requested' }],
  };
  const firestore = createFirestoreStub(
    {
      organizationApplications: { 'firebase-uid': originalApplication },
      organizations: {
        'firebase-uid': { organizationName: 'Existing Organization', status: 'needs_changes' },
      },
    },
    {
      beforeFirstCommit: ({ records, bumpVersion }) => {
        records.get('organizationApplications').set('firebase-uid', {
          ...originalApplication,
          status: 'rejected',
        });
        bumpVersion('organizationApplications/firebase-uid');
      },
    },
  );

  const result = await persistOrganizationApplication({
    db: firestore.db,
    uid: 'firebase-uid',
    profile: { organizationName: 'Resubmitted Organization' },
    serverTimestamp: new Date('2026-12-03T00:00:00.000Z'),
  });

  assert.deepEqual(result, {
    submitted: false,
    created: false,
    reason: 'processed_application',
  });
  assert.equal(firestore.transactionAttempts, 2);
  assert.equal(firestore.read('organizationApplications', 'firebase-uid').status, 'rejected');
  assert.equal(
    firestore.read('organizationApplications', 'firebase-uid').profile.organizationName,
    'Existing Organization',
  );
  assert.equal(firestore.read('organizations', 'firebase-uid').status, 'needs_changes');
});

test('rechecks legacy profile status after a transaction conflict before creating an application', async () => {
  const originalProfile = {
    organizationName: 'Existing Organization',
    status: 'pending',
  };
  const firestore = createFirestoreStub(
    { organizations: { 'firebase-uid': originalProfile } },
    {
      beforeFirstCommit: ({ records, bumpVersion }) => {
        records.get('organizations').set('firebase-uid', {
          ...originalProfile,
          status: 'suspended',
        });
        bumpVersion('organizations/firebase-uid');
      },
    },
  );

  const result = await persistOrganizationApplication({
    db: firestore.db,
    uid: 'firebase-uid',
    profile: { organizationName: 'Replacement Organization' },
    serverTimestamp: new Date('2026-12-03T00:00:00.000Z'),
  });

  assert.deepEqual(result, {
    submitted: false,
    created: false,
    reason: 'terminal_legacy_profile',
  });
  assert.equal(firestore.transactionAttempts, 2);
  assert.equal(firestore.read('organizations', 'firebase-uid').status, 'suspended');
  assert.equal(firestore.read('organizationApplications', 'firebase-uid'), undefined);
});

test('returns a legacy organization profile when its application is missing', () => {
  const profile = {
    organizationName: 'Legacy Organization',
    verificationStatus: 'approved',
  };

  assert.deepEqual(buildOrganizationApplicationView(null, profile), {
    hasApplication: false,
    status: 'approved',
    profile,
    changesRequestedReason: null,
    decisionReason: null,
  });
});

test('normalizes legacy verified profiles to approved', () => {
  const view = buildOrganizationApplicationView(null, {
    verificationStatus: 'verified',
  });

  assert.equal(view.hasApplication, false);
  assert.equal(view.status, 'approved');
});

test('prefers the latest submitted application profile and exposes review reasons', () => {
  const application = {
    status: 'needs_changes',
    profile: { organizationName: 'Updated Organization' },
    changesRequestedReason: 'Add the organization contact role.',
  };

  assert.deepEqual(
    buildOrganizationApplicationView(application, {
      organizationName: 'Old Organization',
      status: 'pending',
    }),
    {
      hasApplication: true,
      status: 'needs_changes',
      profile: application.profile,
      changesRequestedReason: 'Add the organization contact role.',
      decisionReason: null,
    },
  );
});

test('allows only needs-changes applications to be resubmitted', () => {
  assert.equal(canSubmitOrganizationApplication(null), true);
  assert.equal(canSubmitOrganizationApplication(null, { status: 'needs_changes' }), true);
  assert.equal(canSubmitOrganizationApplication(null, { status: 'rejected' }), false);
  assert.equal(canSubmitOrganizationApplication(null, { status: 'suspended' }), false);
  assert.equal(canSubmitOrganizationApplication(null, { status: 'disabled' }), false);
  assert.equal(canSubmitOrganizationApplication({ status: 'Needs Changes' }), true);
  assert.equal(canSubmitOrganizationApplication({ status: 'pending' }), false);
  assert.equal(canSubmitOrganizationApplication({ status: 'approved' }), false);
  assert.equal(canSubmitOrganizationApplication({ status: 'rejected' }), false);
  assert.equal(canSubmitOrganizationApplication({ status: 'suspended' }), false);
});
