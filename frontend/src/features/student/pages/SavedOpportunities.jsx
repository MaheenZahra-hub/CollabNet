import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SubPageHeader from '../components/SubPageHeader';
import SubPageEmptyState, { SubPageGridSkeleton } from '../components/SubPageEmptyState';
import {
  fetchTrackedOpportunities,
  unsaveOpportunityForStudent,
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

export default function SavedOpportunities() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadSaved = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await fetchTrackedOpportunities('All');
      setItems(data);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.message ||
          'Unable to load saved opportunities.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSaved();
  }, [loadSaved]);

  const handleUnsave = async (opportunityId) => {
    setBusyId(opportunityId);
    setFeedback('');
    try {
      await unsaveOpportunityForStudent(opportunityId);
      setItems((prev) =>
        prev.filter((item) => item.opportunityId !== opportunityId)
      );
      setFeedback('Removed opportunity from Saved Opportunities.');
    } catch (err) {
      setError(
        err?.response?.data?.error || 'Could not remove saved opportunity.'
      );
    } finally {
      setBusyId('');
    }
  };

  const handleQuickStatus = async (opportunityId, nextStatus) => {
    setBusyId(opportunityId);
    setFeedback('');
    try {
      const updated = await updateTrackedApplicationStatus(
        opportunityId,
        nextStatus
      );
      setItems((prev) =>
        prev.map((item) =>
          item.opportunityId === opportunityId ? { ...item, ...updated } : item
        )
      );
      setFeedback(`Updated status to "${nextStatus}".`);
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not update status.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <SubPageHeader
        sectionLabel="OPPORTUNITIES"
        currentPage="Saved Opportunities"
        title="Saved Opportunities"
        description="Opportunities you saved for later review or active application planning."
        actions={
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <Link
              to="/student/opportunities"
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
              Browse Opportunities
            </Link>
            <Link
              to="/student/application-tracker"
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
              Open Application Tracker
            </Link>
          </div>
        }
      />

      {feedback && (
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
          {feedback}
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
            Error loading saved opportunities
          </h2>
          <p style={{ margin: '8px auto 16px auto', fontSize: '13px', color: '#7F1D1D', maxWidth: '460px' }}>
            {error}
          </p>
          <button
            type="button"
            onClick={loadSaved}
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
      ) : items.length === 0 ? (
        <SubPageEmptyState
          title="No saved opportunities yet"
          description="Open any opportunity and select Save so it shows up here for quick access."
          primaryAction={{ label: 'Explore Opportunities', to: '/student/opportunities' }}
          secondaryAction={{ label: 'Go to Application Tracker', to: '/student/application-tracker' }}
        />
      ) : (
        <div style={{ display: 'grid', gap: '14px' }}>
          {items.map((item) => {
            const snap = item.opportunitySnapshot || {};
            const isBusy = busyId === item.opportunityId;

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
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--black)' }}>
                      <Link
                        to={`/student/opportunities/${item.opportunityId}`}
                        style={{ color: 'inherit', textDecoration: 'none' }}
                      >
                        {snap.title || item.opportunityId}
                      </Link>
                    </h2>
                    <span className="sd-badge sd-badge-blue">{item.status}</span>
                  </div>

                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--dark-gray)' }}>
                    {snap.organizationName || 'Organization'} • {snap.type || 'Opportunity'} • {snap.location || 'Not specified'}
                  </p>

                  <p style={{ margin: 0, fontSize: '12px', color: 'var(--gray)' }}>
                    Saved: {formatDateLabel(item.savedAt)} • Last Updated: {formatDateLabel(item.updatedAt)}
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={isBusy || item.status === 'Planning to Apply'}
                    onClick={() => handleQuickStatus(item.opportunityId, 'Planning to Apply')}
                    className="sd-focusable"
                    style={{
                      padding: '8px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--border)',
                      backgroundColor: 'var(--white)',
                      color: 'var(--dark-gray)',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: isBusy ? 'default' : 'pointer',
                    }}
                  >
                    Mark Planning
                  </button>

                  <button
                    type="button"
                    disabled={isBusy || item.status === 'Applied'}
                    onClick={() => handleQuickStatus(item.opportunityId, 'Applied')}
                    className="sd-focusable"
                    style={{
                      padding: '8px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--blue-border)',
                      backgroundColor: 'var(--blue-light)',
                      color: 'var(--blue-dark)',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: isBusy ? 'default' : 'pointer',
                    }}
                  >
                    Mark Applied
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleUnsave(item.opportunityId)}
                    className="sd-focusable"
                    style={{
                      padding: '8px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--border)',
                      backgroundColor: 'var(--white)',
                      color: '#B91C1C',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: isBusy ? 'default' : 'pointer',
                    }}
                  >
                    {isBusy ? 'Updating...' : 'Unsave'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

