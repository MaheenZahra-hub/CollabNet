import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInvitationNotificationFields,
  canonicalInvitationIdentity,
  isInvitationResponseAuthorized,
  isValidInvitationResponseStatus,
} from '../src/utils/invitationSecurity.js';

test('canonical identities reject forged sender and conflicting recipient aliases', () => {
  assert.deepEqual(
    canonicalInvitationIdentity('sender-uid', 'recipient-uid'),
    { fromUid: 'sender-uid', toUid: 'recipient-uid' },
  );
  assert.throws(
    () => canonicalInvitationIdentity('sender-uid', 'recipient-uid', {
    fromUid: 'forged-sender',
    senderUid: 'forged-sender',
    toUid: 'forged-recipient',
    recipientUid: 'forged-recipient',
    }),
    /Conflicting invitation identity field/,
  );
});

test('canonical identity rejects missing and self recipients', () => {
  assert.throws(() => canonicalInvitationIdentity('sender-uid', ''), /Recipient UID is required/);
  assert.throws(
    () => canonicalInvitationIdentity('same-uid', 'same-uid'),
    /Cannot send an invitation to yourself/,
  );
});

test('invitation notifications are bound to a matching invitation and fixed content', () => {
  const invitation = {
    fromUid: 'sender-uid',
    senderUid: 'sender-uid',
    toUid: 'recipient-uid',
    recipientUid: 'recipient-uid',
  };
  const notification = buildInvitationNotificationFields(
    'recipient-uid',
    'invite-id',
    invitation,
  );

  assert.equal(notification.invitationId, 'invite-id');
  assert.equal(notification.actorUid, invitation.fromUid);
  assert.equal(notification.recipientUid, invitation.toUid);
  assert.equal(notification.type, 'invitation');
  assert.equal(notification.title, 'New Collaboration Invitation');
  assert.equal(notification.body, 'You have a new collaboration invitation.');
  assert.equal(notification.link, '/my-teams');
  assert.equal(notification.isRead, false);
  assert.throws(
    () => buildInvitationNotificationFields('other-uid', 'invite-id', invitation),
    /identities do not match/,
  );
  assert.throws(
    () => buildInvitationNotificationFields('recipient-uid', 'invite-id', {
      ...invitation,
      recipientUid: 'forged-recipient',
    }),
    /Conflicting invitation identity field/,
  );
});

test('only accepted and declined are valid invitation responses', () => {
  assert.equal(isValidInvitationResponseStatus('accepted'), true);
  assert.equal(isValidInvitationResponseStatus('declined'), true);
  assert.equal(isValidInvitationResponseStatus('pending'), false);
  assert.equal(isValidInvitationResponseStatus('revoked'), false);
});

test('only the canonical recipient can respond to a pending invitation', () => {
  const invitation = {
    fromUid: 'sender-uid',
    senderUid: 'sender-uid',
    toUid: 'recipient-uid',
    recipientUid: 'recipient-uid',
    status: 'pending',
  };

  assert.equal(isInvitationResponseAuthorized(invitation, 'recipient-uid'), true);
  assert.equal(isInvitationResponseAuthorized(invitation, 'sender-uid'), false);
  assert.equal(isInvitationResponseAuthorized({ ...invitation, status: 'accepted' }, 'recipient-uid'), false);
  assert.equal(
    isInvitationResponseAuthorized({ ...invitation, recipientUid: 'forged-uid' }, 'recipient-uid'),
    false,
  );
});
