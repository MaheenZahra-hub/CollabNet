
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import SubPageHeader from '../components/SubPageHeader';
import SubPageFilterBar from '../components/SubPageFilterBar';
import SubPageEmptyState, { SubPageGridSkeleton } from '../components/SubPageEmptyState';
import {
  APPLICATION_STATUSES,
  fetchTrackedOpportunities,
  updateTrackedApplicationStatus,
} from '../../../services/savedOpportunityService.js';

function formatDateLabel(isoString) {
  if (!isoString) return '—';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function ApplicationTracking() {
  const [allItems, setAllItems] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [statusFeedback, setStatusFeedback] = useState('');

  const loadTracked = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await fetchTrackedOpportunities('All');
      setAllItems(data);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.message ||
          'Unable to load tracked applications.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTracked();
  }, [loadTracked]);

  const handleStatusChange = async (opportunityId, nextStatus) => {
    setUpdatingId(opportunityId);
    setStatusFeedback('');
    try {
      const updated = await updateTrackedApplicationStatus(
        opportunityId,
        nextStatus
      );
      setAllItems((prev) =>
        prev.map((item) =>
          item.opportunityId === opportunityId ? { ...item, ...updated } : item
        )
      );
      setStatusFeedback(`Status updated to "${nextStatus}".`);
    } catch (err) {
      setError(
        err?.response?.data?.error || 'Failed to update application status.'
      );
    } finally {
      setUpdatingId('');
    }
  };

  const filterTabs = useMemo(() => {
    const counts = allItems.reduce((acc, item) => {
      acc[item.status] = (acc[item.status] || 0) + 1;
      return acc;
    }, {});

    return [
      { id: 'All', label: 'All', count: allItems.length },
      ...APPLICATION_STATUSES.map((st) => ({
        id: st,
        label: st,
        count: counts[st] || 0,
      })),
    ];
  }, [allItems]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      const matchesStatus =
        selectedStatus === 'All' || item.status === selectedStatus;
      if (!matchesStatus) return false;
      if (!q) return true;

      const snap = item.opportunitySnapshot || {};
      const haystack = [
        snap.title,
        snap.organizationName,
        snap.type,
        snap.location,
        item.status,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [allItems, selectedStatus, searchQuery]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <SubPageHeader
        sectionLabel="APPLICATION TRACKER"
        currentPage="Application Tracking"
        title="Application Tracking"
        description="Monitor every saved, planned, applied, interviewed, or closed opportunity in one place."
        actions={
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <Link
              to="/student/saved-opportunities"
              className="sd-focusable"
              style={{
                padding: '10px 16px',
                borderRadius: '10px',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--white)',
                color: 'var(--dark-gray)',
                fontSize: '12.5px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Saved Opportunities
            </Link>
            <Link
              to="/student/opportunities"
              className="sd-focusable"
              style={{
                padding: '10px 16px',
                borderRadius: '10px',
                backgroundColor: 'var(--blue)',
                color: '#FFFFFF',
                fontSize: '12.5px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Browse Opportunities
            </Link>
          </div>
        }
      />

      <SubPageFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search by role, organization, or status..."
        tabs={filterTabs}
        activeTab={selectedStatus}
        onTabChange={setSelectedStatus}
      />

      {statusFeedback && (
        <div
          role="status"
          className="sd-card"
          style={{
            padding: '12px 16px',
            backgroundColor: '#EEF2FF',
            borderColor: '#C7D2FE',
            color: '#3730A3',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {statusFeedback}
        </div>
      )}

      {loading ? (
        <SubPageGridSkeleton count={4} />
      ) : error ? (
        <div
          role="alert"
          className="sd-card"
          style={{
            padding: '28px 24px',
            textAlign: 'center',
            borderColor: '#FECACA',
            backgroundColor: '#FEF2F2',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#991B1B' }}>
            Error loading applications
          </h2>
          <p style={{ margin: '8px auto 16px auto', fontSize: '13px', color: '#7F1D1D', maxWidth: '460px' }}>
            {error}
          </p>
          <button
            type="button"
            onClick={loadTracked}
            className="sd-focusable"
            style={{
              padding: '9px 18px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#B91C1C',
              color: '#FFFFFF',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Retry
          </button>
        </div>
      ) : visibleItems.length === 0 ? (
        <SubPageEmptyState
          title="No tracked applications found"
          description={
            selectedStatus !== 'All' || searchQuery.trim()
              ? 'No tracked items match your current filter or search.'
              : 'Save an opportunity to start tracking your application progress.'
          }
          primaryAction={
            selectedStatus !== 'All' || searchQuery.trim()
              ? {
                  label: 'Reset Filters',
                  onClick: () => {
                    setSelectedStatus('All');
                    setSearchQuery('');
                  },
                }
              : { label: 'Browse Opportunities', to: '/student/opportunities' }
          }
        />
      ) : (
        <div style={{ display: 'grid', gap: '14px' }}>
          {visibleItems.map((item) => {
            const snap = item.opportunitySnapshot || {};
            const isUpdating = updatingId === item.opportunityId;

            return (
              <article
                key={item.id || item.opportunityId}
                className="sd-card"
                style={{
                  padding: '20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--black)' }}>
                    <Link
                      to={`/student/opportunities/${item.opportunityId}`}
                      style={{ color: 'inherit', textDecoration: 'none' }}
                    >
                      {snap.title || item.opportunityId}
                    </Link>
                  </h2>

                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--dark-gray)' }}>
                    {snap.organizationName || 'Organization'} • {snap.type || 'Opportunity'} • {snap.location || 'Not specified'}
                  </p>

                  <p style={{ margin: 0, fontSize: '12px', color: 'var(--gray)' }}>
                    Saved: {formatDateLabel(item.savedAt)} • Applied: {formatDateLabel(item.appliedAt)} • Updated: {formatDateLabel(item.updatedAt)}
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <label
                    htmlFor={`status-${item.opportunityId}`}
                    style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--dark-gray)' }}
                  >
                    Status:
                  </label>
                  <select
                    id={`status-${item.opportunityId}`}
                    value={item.status}
                    disabled={isUpdating}
                    onChange={(e) =>
                      handleStatusChange(item.opportunityId, e.target.value)
                    }
                    className="sd-focusable"
                    style={{
                      padding: '8px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--border)',
                      backgroundColor: 'var(--white)',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: 'var(--black)',
                    }}
                  >
                    {APPLICATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
