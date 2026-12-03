import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  collection,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../../../config/firebase';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import { useAuth } from '../../../context/authContext';
import SubPageHeader from '../components/SubPageHeader';
import SubPageFilterBar from '../components/SubPageFilterBar';
import SubPageEmptyState, { SubPageGridSkeleton } from '../components/SubPageEmptyState';

function getSafeNotificationLink(rawLink) {
  if (typeof rawLink !== 'string') return '/student/notifications';
  const trimmed = rawLink.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '/student/notifications';
  }
  return trimmed;
}

export default function StudentNotifications() {
  const { user, currentUser } = useAuth();
  const activeUser = user || currentUser;

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!activeUser?.uid) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setLoadError('');
      const q = query(
        collection(db, 'notifications'),
        where('recipientUid', '==', activeUser.uid)
      );
      const snap = await getDocs(q);

      const items = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => {
          const aSec = a.createdAt?.seconds || 0;
          const bSec = b.createdAt?.seconds || 0;
          return bSec - aSec;
        });

      setNotifications(items);
    } catch (err) {
      console.error('Failed to load notifications:', err);
      setLoadError('Unable to load your notifications right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [activeUser?.uid]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (mounted) await loadNotifications();
    })();
    return () => {
      mounted = false;
    };
  }, [loadNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return notifications.filter((item) => {
      if (activeTab === 'unread' && item.isRead) return false;
      if (
        activeTab === 'invitations' &&
        !['invitation', 'invitation_accepted', 'team_invite', 'invite_response'].includes(item.type)
      ) {
        return false;
      }
      if (
        activeTab === 'projects' &&
        !['task_assigned', 'project_update'].includes(item.type)
      ) {
        return false;
      }
      if (
        activeTab === 'opportunities' &&
        !['opportunity_match', 'opportunity_deadline', 'roadmap_reminder'].includes(item.type)
      ) {
        return false;
      }

      if (!q) return true;
      return (
        (item.title || '').toLowerCase().includes(q) ||
        (item.body || '').toLowerCase().includes(q)
      );
    });
  }, [notifications, activeTab, searchQuery]);

  const handleMarkAsRead = async (notificationId) => {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    if (!activeUser?.uid || unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      const batch = writeBatch(db);
      notifications
        .filter((n) => !n.isRead)
        .forEach((n) => {
          batch.update(doc(db, 'notifications', n.id), { isRead: true });
        });
      await batch.commit();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    } finally {
      setMarkingAll(false);
    }
  };

  const formatTimestamp = (ts) => {
    if (!ts?.seconds) return 'Recently';
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ts.seconds * 1000));
  };

  const filterTabs = [
    { id: 'all', label: 'All Alerts', count: notifications.length },
    { id: 'unread', label: 'Unread', count: unreadCount },
    { id: 'invitations', label: 'Team Invites' },
    { id: 'projects', label: 'Project Tasks' },
    { id: 'opportunities', label: 'Roadmaps & Deadlines' },
  ];

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        <SubPageHeader
          sectionLabel="WORKSPACE ACTIVITY & ALERTS"
          currentPage="Notifications"
          title="Notifications"
          description="Track team invitations, project updates, roadmap reminders, and opportunity alerts."
          action={
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <Link
                to="/student/settings"
                className="sd-focusable"
                style={{
                  padding: '8px 14px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  color: '#334155',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                Notification Preferences
              </Link>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  disabled={markingAll}
                  className="sd-hero-cta-primary sd-focusable"
                  style={{ border: 'none', cursor: markingAll ? 'not-allowed' : 'pointer' }}
                >
                  <span>{markingAll ? 'Updating...' : `Mark All Read (${unreadCount})`}</span>
                </button>
              )}
            </div>
          }
        />

        <SubPageFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search notifications by title or message..."
          tabs={filterTabs}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />

        {loading ? (
          <SubPageGridSkeleton count={4} />
        ) : loadError ? (
          <div
            role="alert"
            className="sd-card"
            style={{
              padding: '24px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '16px',
              flexWrap: 'wrap',
              borderColor: '#FECDD3',
              backgroundColor: '#FFF1F2',
            }}
          >
            <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#9F1239' }}>
              {loadError}
            </span>
            <button
              type="button"
              onClick={loadNotifications}
              className="sd-focusable"
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                border: '1px solid #FDA4AF',
                backgroundColor: '#FFFFFF',
                color: '#9F1239',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Retry
            </button>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <SubPageEmptyState
            title={
              notifications.length === 0
                ? 'You are all caught up'
                : 'No notifications match this filter'
            }
            description={
              notifications.length === 0
                ? 'Team invitations, project updates, and opportunity alerts will appear here as you collaborate.'
                : 'Switch filter tabs or clear your search query to view earlier notifications.'
            }
            primaryAction={
              notifications.length === 0
                ? { label: 'Find Teammates', to: '/student/discovery' }
                : {
                    label: 'Show All Alerts',
                    onClick: () => {
                      setActiveTab('all');
                      setSearchQuery('');
                    },
                  }
            }
            secondaryAction={{ label: 'Back to Dashboard', to: '/student/dashboard' }}
          />
        ) : (
          <section
            aria-label="Notifications list"
            style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            {filteredNotifications.map((item) => {
              const safeLink = getSafeNotificationLink(item.link);
              return (
                <article
                  key={item.id}
                  className="sd-card"
                  style={{
                    padding: '18px 20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '16px',
                    flexWrap: 'wrap',
                    backgroundColor: item.isRead ? '#FFFFFF' : '#EFF6FF',
                    borderColor: item.isRead ? 'var(--border)' : '#BFDBFE',
                  }}
                >
                  <div style={{ flex: 1, minWidth: '240px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      {!item.isRead && (
                        <span
                          aria-label="Unread"
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            backgroundColor: '#2563EB',
                            flexShrink: 0,
                          }}
                        />
                      )}
                      <h2 style={{ margin: 0, fontSize: '14.5px', fontWeight: 700, color: '#0F172A' }}>
                        {item.title || 'Workspace Update'}
                      </h2>
                      <span style={{ fontSize: '11.5px', color: '#64748B' }}>
                        · {formatTimestamp(item.createdAt)}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '13px', color: '#475569', lineHeight: 1.55 }}>
                      {item.body}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Link
                      to={safeLink}
                      onClick={() => {
                        if (!item.isRead) handleMarkAsRead(item.id);
                      }}
                      className="sd-focusable"
                      style={{
                        padding: '7px 14px',
                        borderRadius: '9px',
                        backgroundColor: 'var(--blue)',
                        color: '#FFFFFF',
                        fontSize: '12px',
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      Open →
                    </Link>

                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkAsRead(item.id)}
                        className="sd-focusable"
                        style={{
                          padding: '7px 12px',
                          borderRadius: '9px',
                          border: '1px solid #CBD5E1',
                          backgroundColor: '#FFFFFF',
                          color: '#334155',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}