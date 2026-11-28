import { useEffect, useMemo, useState } from 'react';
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

export default function StudentNotifications() {
  const { user, currentUser } = useAuth();
  const activeUser = user || currentUser;

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadNotifications() {
      if (!activeUser?.uid) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const q = query(
          collection(db, 'notifications'),
          where('recipientUid', '==', activeUser.uid)
        );
        const snap = await getDocs(q);
        if (!mounted) return;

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
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadNotifications();
    return () => {
      mounted = false;
    };
  }, [activeUser?.uid]);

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
        item.type !== 'invitation' &&
        item.type !== 'invitation_accepted'
      ) {
        return false;
      }
      if (activeTab === 'opportunities' && item.type !== 'opportunity_match') {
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
    { id: 'opportunities', label: 'Opportunity Matches' },
  ];

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        <SubPageHeader
          sectionLabel="WORKSPACE ACTIVITY & ALERTS"
          currentPage="Notifications"
          title="Notifications"
          description="Track team invitations, project updates, and matched campus opportunities in one place."
          action={
            unreadCount > 0 ? (
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={markingAll}
                className="sd-hero-cta-primary sd-focusable"
                style={{ border: 'none', cursor: markingAll ? 'not-allowed' : 'pointer' }}
              >
                <span>{markingAll ? 'Updating...' : `Mark All Read (${unreadCount})`}</span>
              </button>
            ) : null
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
            {filteredNotifications.map((item) => (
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
                  {item.link && (
                    <Link
                      to={item.link}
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
                  )}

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
            ))}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}