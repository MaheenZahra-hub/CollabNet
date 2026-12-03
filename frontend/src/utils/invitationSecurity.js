const requireUid = (uid, label) => {
  if (typeof uid !== 'string' || !uid.trim()) {
    throw new Error(`${label} is required.`);
  }
  return uid.trim();
};

export const canonicalInvitationIdentity = (senderUid, recipientUid, aliases = {}) => {
  const fromUid = requireUid(senderUid, 'Sender UID');
  const toUid = requireUid(recipientUid, 'Recipient UID');

  if (fromUid === toUid) {
    throw new Error('Cannot send an invitation to yourself.');
  }

  for (const [field, expected] of [
    ['fromUid', fromUid],
    ['senderUid', fromUid],
    ['toUid', toUid],
    ['recipientUid', toUid],
  ]) {
    if (aliases[field] !== undefined && aliases[field] !== expected) {
      throw new Error(`Conflicting invitation identity field: ${field}.`);
    }
  }

  return { fromUid, toUid };
};

export const isValidInvitationResponseStatus = (status) =>
  status === 'accepted' || status === 'declined';

export const isInvitationResponseAuthorized = (invitation, recipientUid) => {
  if (!invitation || typeof recipientUid !== 'string' || !recipientUid.trim()) {
    return false;
  }

  const { fromUid, toUid } = invitation;
  return typeof fromUid === 'string'
    && fromUid.length > 0
    && typeof toUid === 'string'
    && toUid === recipientUid.trim()
    && fromUid !== toUid
    && (invitation.senderUid === undefined || invitation.senderUid === fromUid)
    && (invitation.recipientUid === undefined || invitation.recipientUid === toUid)
    && invitation.status === 'pending';
};

export const buildInvitationNotificationFields = (recipientUid, invitationId, invitation) => {
  const identity = canonicalInvitationIdentity(
    invitation?.fromUid,
    invitation?.toUid,
    {
      senderUid: invitation?.senderUid,
      recipientUid: invitation?.recipientUid,
    },
  );
  const validRecipient = requireUid(recipientUid, 'Recipient UID');
  const validInvitationId = requireUid(invitationId, 'Invitation ID');

  if (identity.toUid !== validRecipient) {
    throw new Error('Invitation notification identities do not match.');
  }

  return {
    invitationId: validInvitationId,
    recipientUid: validRecipient,
    actorUid: identity.fromUid,
    type: 'invitation',
    title: 'New Collaboration Invitation',
    body: 'You have a new collaboration invitation.',
    link: '/my-teams',
    isRead: false,
  };
};
