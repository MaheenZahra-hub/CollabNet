/**
 * @file notificationController.js
 * @description HTTP handlers for student notifications and preferences.
 */

import {
  createNotificationSafe,
  getNotificationsForStudent,
  getPreferencesForStudent,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  updatePreferencesForStudent,
} from '../services/notificationService.js';

export async function listMyNotifications(req, res) {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      return res.status(401).json({ success: false, error: 'Unauthorized.' });
    }

    const filter = ['all', 'unread', 'read'].includes(req.query?.filter)
      ? req.query.filter
      : 'all';
    const items = await getNotificationsForStudent(uid, {
      filter,
      limit: req.query?.limit,
    });

    return res.status(200).json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (err) {
    console.error('Error listing notifications:', err);
    return res.status(500).json({ success: false, error: 'Failed to load notifications.' });
  }
}

export async function getMyUnreadCount(req, res) {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      return res.status(401).json({ success: false, error: 'Unauthorized.' });
    }

    const unreadCount = await getUnreadNotificationCount(uid);
    return res.status(200).json({
      success: true,
      unreadCount,
    });
  } catch (err) {
    console.error('Error fetching unread notification count:', err);
    return res.status(500).json({ success: false, error: 'Failed to fetch unread count.' });
  }
}

export async function markSingleNotificationRead(req, res) {
  try {
    const uid = req.user?.uid;
    const { id } = req.params;
    if (!uid) {
      return res.status(401).json({ success: false, error: 'Unauthorized.' });
    }
    if (!id) {
      return res.status(400).json({ success: false, error: 'Notification ID is required.' });
    }

    const result = await markNotificationAsRead(uid, id);
    if (!result.ok) {
      return res.status(result.code).json({ success: false, error: result.error });
    }

    return res.status(200).json({ success: true, data: result.data });
  } catch (err) {
    console.error('Error marking notification as read:', err);
    return res.status(500).json({ success: false, error: 'Failed to update notification.' });
  }
}

export async function markAllMyNotificationsRead(req, res) {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      return res.status(401).json({ success: false, error: 'Unauthorized.' });
    }

    const summary = await markAllNotificationsAsRead(uid);
    return res.status(200).json({ success: true, ...summary });
  } catch (err) {
    console.error('Error marking all notifications as read:', err);
    return res.status(500).json({ success: false, error: 'Failed to mark notifications as read.' });
  }
}

export async function getMyNotificationPreferences(req, res) {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      return res.status(401).json({ success: false, error: 'Unauthorized.' });
    }

    const preferences = await getPreferencesForStudent(uid);
    return res.status(200).json({ success: true, data: preferences });
  } catch (err) {
    console.error('Error loading notification preferences:', err);
    return res.status(500).json({ success: false, error: 'Failed to load preferences.' });
  }
}

export async function updateMyNotificationPreferences(req, res) {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      return res.status(401).json({ success: false, error: 'Unauthorized.' });
    }

    const preferences = await updatePreferencesForStudent(uid, req.body || {});
    return res.status(200).json({ success: true, data: preferences });
  } catch (err) {
    console.error('Error updating notification preferences:', err);
    return res.status(500).json({ success: false, error: 'Failed to save preferences.' });
  }
}

export async function emitStudentNotificationEvent(req, res) {
  try {
    const actorUid = req.user?.uid;
    if (!actorUid) {
      return res.status(401).json({ success: false, error: 'Unauthorized.' });
    }

    const {
      recipientUid,
      type,
      title,
      body,
      link = '/student/notifications',
      dedupeKey = null,
      metadata = {},
    } = req.body || {};

    if (!type || !title || !body) {
      return res.status(400).json({
        success: false,
        error: 'type, title, and body are required.',
      });
    }

    // Default recipient to authenticated student if omitted (e.g., self-reminders or account updates)
    const targetUid = recipientUid || actorUid;

    const created = await createNotificationSafe({
      recipientUid: targetUid,
      type,
      title,
      body,
      link,
      dedupeKey,
      metadata: { ...metadata, triggeredBy: actorUid },
    });

    return res.status(201).json({
      success: true,
      data: created,
    });
  } catch (err) {
    console.error('Error emitting notification event:', err);
    return res.status(500).json({ success: false, error: 'Failed to process notification event.' });
  }
}