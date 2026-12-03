import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Spinner from '../../../components/ui/Spinner';
import { getMyOrganizationApplication } from '../../../services/orgService';

const statusLabels = {
  pending: 'Pending verification',
  needs_changes: 'Changes requested',
  rejected: 'Application rejected',
  suspended: 'Organization suspended',
};

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
};

export default function PendingApproval() {
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;

    const loadApplication = async () => {
      try {
        const response = await getMyOrganizationApplication();
        const data = response?.data;
        if (!active) return;

        if (data?.status === 'approved') {
          navigate('/org-dashboard', { replace: true });
          return;
        }
        if (
          !data?.hasApplication
          && ['pending', 'needs_changes', 'draft', 'not_submitted'].includes(data?.status)
        ) {
          navigate('/register-org', { replace: true });
          return;
        }

        setApplication(data);
        setError('');
      } catch (loadError) {
        if (active) {
          setError(loadError?.message || 'Unable to load your application status.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadApplication();
    return () => {
      active = false;
    };
  }, [navigate, reload]);

  const status = application?.status || 'pending';
  const reason = status === 'needs_changes'
    ? application?.changesRequestedReason
    : application?.decisionReason;

  return (
    <main className="auth-page">
      <section
        className="auth-form-section"
        aria-labelledby="organization-application-status-title"
      >
        <div className="auth-form-container">
          <Link className="auth-back-link" to="/">
            Back to CollabNet
          </Link>
          <div className="auth-heading">
            <span className="section-label">ORGANIZATION VERIFICATION</span>
            <h1 id="organization-application-status-title">
              {statusLabels[status] || 'Application status'}
            </h1>
          </div>

          {loading ? (
            <Spinner label="Loading application status..." />
          ) : error ? (
            <div className="form-error" role="alert">
              <p>{error}</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setLoading(true);
                  setReload((current) => current + 1);
                }}
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="auth-form">
              {status === 'pending' && (
                <>
                  <p role="status">
                    Your organization application has been submitted and is waiting for administrator review.
                  </p>
                  {formatDate(application?.submittedAt) && (
                    <p className="form-hint">
                      Submitted {formatDate(application.submittedAt)}
                    </p>
                  )}
                  {formatDate(application?.lastResubmittedAt) && (
                    <p className="form-hint">
                      Last updated {formatDate(application.lastResubmittedAt)}
                    </p>
                  )}
                </>
              )}

              {status === 'needs_changes' && (
                <>
                  <p role="status">
                    An administrator requested updates before the application can be reviewed again.
                  </p>
                  {reason && <p className="form-error">{reason}</p>}
                  <Link className="btn btn-primary auth-submit" to="/register-org">
                    Edit and resubmit application
                  </Link>
                </>
              )}

              {status === 'rejected' && (
                <>
                  <p role="status">
                    Your organization application was rejected. Contact an administrator if you need more information.
                  </p>
                  {reason && <p className="form-error">{reason}</p>}
                </>
              )}

              {status === 'suspended' && (
                <p role="status">
                  This organization account is suspended. Contact an administrator for assistance.
                </p>
              )}
              {!['pending', 'needs_changes', 'rejected', 'suspended'].includes(status) && (
                <p role="status">
                  This organization profile is not eligible for application submission. Contact an administrator.
                </p>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
