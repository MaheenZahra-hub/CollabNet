import { useEffect, useMemo, useState } from 'react';
import Spinner from '../../../components/ui/Spinner';
import {
  createOrganizationEvent,
  deleteOrganizationEvent,
  getOrganizationEvents,
  updateOrganizationEvent,
} from '../../../services/orgService';
import './OrgDashboard.css';

const emptyEvent = {
  title: '',
  type: 'opportunity',
  category: '',
  description: '',
  eligibility: '',
  requiredSkills: '',
  preferredSkills: '',
  eligibleUniversities: '',
  locationType: 'remote',
  location: '',
  startDate: '',
  endDate: '',
  applicationDeadline: '',
  participantLimit: '',
  applicationMethod: 'external',
  applicationUrl: '',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
  bannerUrl: '',
};

const statusFilters = [
  { value: 'all', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
  { value: 'closed', label: 'Closed' },
  { value: 'expired', label: 'Expired' },
  { value: 'archived', label: 'Archived' },
];

const toDateTimeInput = (value) => {
  const date = value?.toDate ? value.toDate() : value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return '';
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
};

const toIsoTimestamp = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Enter a valid date and time.');
  }
  return date.toISOString();
};

const toListInput = (value) => (Array.isArray(value) ? value.join(', ') : '');

const getFormFromEvent = (event) => ({
  ...emptyEvent,
  title: event.title || '',
  type: event.type || 'opportunity',
  category: event.category || '',
  description: event.description || '',
  eligibility: event.eligibility || '',
  requiredSkills: toListInput(event.requiredSkills || event.skills),
  preferredSkills: toListInput(event.preferredSkills),
  eligibleUniversities: toListInput(event.eligibleUniversities),
  locationType: event.locationType || 'remote',
  location: event.location || '',
  startDate: toDateTimeInput(event.startDate || event.eventDate),
  endDate: toDateTimeInput(event.endDate),
  applicationDeadline: toDateTimeInput(event.applicationDeadline || event.deadline),
  participantLimit: event.participantLimit ? String(event.participantLimit) : '',
  applicationMethod: event.applicationMethod || 'external',
  applicationUrl: event.applicationUrl || event.applyUrl || '',
  contactName: event.contactName || '',
  contactEmail: event.contactEmail || '',
  contactPhone: event.contactPhone || '',
  bannerUrl: event.bannerUrl || '',
});

const splitList = (value) => value.split(',').map((item) => item.trim()).filter(Boolean);

const getPublishErrors = (form) => {
  const errors = [];
  if (form.title.trim().length < 3) errors.push('Title must be at least 3 characters.');
  if (form.description.trim().length < 10) errors.push('Description must be at least 10 characters.');
  if (!form.category.trim()) errors.push('Category is required.');
  if (!form.startDate) errors.push('Start date is required.');
  if (!form.applicationDeadline) errors.push('Application deadline is required.');
  if (['onsite', 'hybrid'].includes(form.locationType) && !form.location.trim()) {
    errors.push('Location is required for on-site or hybrid opportunities.');
  }
  if (form.endDate && form.startDate && new Date(form.endDate) < new Date(form.startDate)) {
    errors.push('End date must be on or after the start date.');
  }
  if (
    form.applicationDeadline
    && form.startDate
    && new Date(form.applicationDeadline) > new Date(form.startDate)
  ) {
    errors.push('Application deadline must be on or before the start date.');
  }
  if (
    form.applicationDeadline
    && new Date(form.applicationDeadline).getTime() <= Date.now()
  ) {
    errors.push('This opportunity has expired. Update its application deadline to a future time to publish, or save your edits as a draft.');
  }
  if (form.applicationMethod === 'external' && !form.applicationUrl.trim()) {
    errors.push('Application URL is required for external applications.');
  }
  if (form.applicationMethod === 'internal') {
    errors.push('Internal applications are unavailable until persistent application records are supported.');
  }
  return errors;
};

const toPayload = (form, status) => {
  const startDate = toIsoTimestamp(form.startDate);
  const endDate = toIsoTimestamp(form.endDate);
  const applicationDeadline = toIsoTimestamp(form.applicationDeadline);

  return {
    ...form,
    startDate,
    eventDate: startDate,
    endDate,
    applicationDeadline,
    deadline: applicationDeadline,
    requiredSkills: splitList(form.requiredSkills),
    skills: splitList(form.requiredSkills),
    preferredSkills: splitList(form.preferredSkills),
    eligibleUniversities: splitList(form.eligibleUniversities),
    participantLimit: form.participantLimit || null,
    status,
  };
};

const visibleStatus = (status) => (status === 'active' ? 'published' : status || 'draft');

export default function OrganizationOpportunities() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState([]);
  const [form, setForm] = useState(emptyEvent);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    const loadEvents = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await getOrganizationEvents();
        if (active) setEvents(Array.isArray(response.data) ? response.data : []);
      } catch (loadError) {
        if (active) setError(loadError?.message || 'Unable to load opportunities.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadEvents();
    return () => {
      active = false;
    };
  }, [reload]);

  const resetForm = () => {
    setForm(emptyEvent);
    setEditingId(null);
    setPreviewing(false);
    setValidationErrors([]);
  };

  const save = async (status) => {
    setSaving(true);
    setError('');
    setValidationErrors([]);
    try {
      const payload = toPayload(form, status);
      if (editingId) await updateOrganizationEvent(editingId, payload);
      else await createOrganizationEvent(payload);
      resetForm();
      setReload((count) => count + 1);
    } catch (saveError) {
      setError(saveError?.message || 'Unable to save the opportunity.');
      setValidationErrors(saveError?.validationErrors || []);
    } finally {
      setSaving(false);
    }
  };

  const startPreview = () => {
    const errors = getPublishErrors(form);
    setValidationErrors(errors);
    setError('');
    if (errors.length === 0) setPreviewing(true);
  };

  const edit = (event) => {
    setEditingId(event.id);
    setForm(getFormFromEvent(event));
    setPreviewing(false);
    setValidationErrors([]);
    setError('');
  };

  const updateStatus = async (event, status) => {
    setSaving(true);
    setError('');
    try {
      await updateOrganizationEvent(event.id, toPayload(getFormFromEvent(event), status));
      setReload((count) => count + 1);
    } catch (statusError) {
      setError(statusError?.message || 'Unable to update opportunity status.');
      setValidationErrors(statusError?.validationErrors || []);
    } finally {
      setSaving(false);
    }
  };

  const removeEvent = async (event) => {
    if (!window.confirm('Delete this opportunity?')) return;
    try {
      await deleteOrganizationEvent(event.id);
      setReload((count) => count + 1);
    } catch (deleteError) {
      setError(deleteError?.message || 'Unable to delete the opportunity.');
    }
  };

  const filteredEvents = useMemo(
    () => events.filter((event) => statusFilter === 'all' || visibleStatus(event.status) === statusFilter),
    [events, statusFilter],
  );

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };
  const editingExpired = Boolean(
    editingId && events.find((event) => event.id === editingId && event.status === 'expired'),
  );

  return (
    <main className="section-container od-main">
      <div className="od-stack">
        <header className="od-card od-card-head">
          <h1 className="od-card-title">Opportunities</h1>
          <p className="od-card-sub">Create, publish, and manage organization-owned events.</p>
        </header>

        {(error || validationErrors.length > 0) && (
          <section className="od-card od-refresh-error" role="alert">
            {error && <p className="od-error-text">{error}</p>}
            {validationErrors.length > 0 && (
              <ul className="od-validation-list">
                {validationErrors.map((message) => <li key={message}>{message}</li>)}
              </ul>
            )}
            {error && <button type="button" className="od-btn od-btn-primary" onClick={() => setReload((count) => count + 1)}>Retry</button>}
          </section>
        )}

        <section className="od-card od-opportunity-form">
          <h2 className="od-card-title">{editingId ? 'Edit opportunity' : 'New opportunity'}</h2>
          <p className="od-card-sub">Save a draft at any time. Publishing requires the key dates and application details.</p>
          {editingExpired && (
            <p className="od-card-sub" role="status">
              This opportunity is expired. You can still edit and save it as a draft; publishing is rejected while its application deadline remains in the past.
            </p>
          )}
          <div className="od-form-grid">
            <label className="od-form-field">
              <span>Title</span>
              <input className="od-input" value={form.title} maxLength={120} onChange={updateField('title')} />
            </label>
            <label className="od-form-field">
              <span>Type</span>
              <select className="od-input" value={form.type} onChange={updateField('type')}>
                <option value="opportunity">Opportunity</option>
                <option value="event">Event</option>
                <option value="internship">Internship</option>
                <option value="research">Research</option>
                <option value="hackathon">Hackathon</option>
                <option value="fellowship">Fellowship</option>
                <option value="part_time">Part-time</option>
                <option value="volunteer">Volunteer</option>
              </select>
            </label>
            <label className="od-form-field">
              <span>Category</span>
              <input className="od-input" placeholder="e.g. Hackathon, Competition, Workshop" value={form.category} maxLength={60} onChange={updateField('category')} />
            </label>
            <label className="od-form-field od-form-span">
              <span>Description</span>
              <textarea className="od-input" rows={5} maxLength={3000} value={form.description} onChange={updateField('description')} />
            </label>
            <label className="od-form-field od-form-span">
              <span>Eligibility</span>
              <textarea className="od-input" rows={3} maxLength={1500} placeholder="Who can participate or apply?" value={form.eligibility} onChange={updateField('eligibility')} />
            </label>
            <label className="od-form-field">
              <span>Required skills (comma separated)</span>
              <input className="od-input" value={form.requiredSkills} onChange={updateField('requiredSkills')} />
            </label>
            <label className="od-form-field">
              <span>Preferred skills (comma separated)</span>
              <input className="od-input" value={form.preferredSkills} onChange={updateField('preferredSkills')} />
            </label>
            <label className="od-form-field od-form-span">
              <span>Eligible universities (comma separated; leave blank for all)</span>
              <input className="od-input" value={form.eligibleUniversities} onChange={updateField('eligibleUniversities')} />
            </label>
            <label className="od-form-field">
              <span>Location type</span>
              <select className="od-input" value={form.locationType} onChange={updateField('locationType')}>
                <option value="remote">Remote</option>
                <option value="onsite">On-site</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </label>
            <label className="od-form-field">
              <span>Location</span>
              <input className="od-input" maxLength={200} value={form.location} onChange={updateField('location')} />
            </label>
            <label className="od-form-field">
              <span>Start date</span>
              <input className="od-input" type="datetime-local" value={form.startDate} onChange={updateField('startDate')} />
            </label>
            <label className="od-form-field">
              <span>End date</span>
              <input className="od-input" type="datetime-local" value={form.endDate} onChange={updateField('endDate')} />
            </label>
            <label className="od-form-field">
              <span>Application deadline</span>
              <input className="od-input" type="datetime-local" value={form.applicationDeadline} onChange={updateField('applicationDeadline')} />
            </label>
            <label className="od-form-field">
              <span>Participant limit / seats</span>
              <input className="od-input" type="number" min="1" max="100000" value={form.participantLimit} onChange={updateField('participantLimit')} />
            </label>
            <label className="od-form-field">
              <span>Application method</span>
              <select className="od-input" value={form.applicationMethod} onChange={updateField('applicationMethod')}>
                <option value="external">External application link</option>
                <option value="internal">Internal application (not currently available)</option>
              </select>
            </label>
            {form.applicationMethod === 'external' && (
              <label className="od-form-field">
                <span>Application URL</span>
                <input className="od-input" type="url" maxLength={2048} value={form.applicationUrl} onChange={updateField('applicationUrl')} />
              </label>
            )}
            <label className="od-form-field">
              <span>Contact name</span>
              <input className="od-input" maxLength={100} value={form.contactName} onChange={updateField('contactName')} />
            </label>
            <label className="od-form-field">
              <span>Contact email</span>
              <input className="od-input" type="email" maxLength={254} value={form.contactEmail} onChange={updateField('contactEmail')} />
            </label>
            <label className="od-form-field">
              <span>Contact phone</span>
              <input className="od-input" type="tel" maxLength={40} value={form.contactPhone} onChange={updateField('contactPhone')} />
            </label>
            <label className="od-form-field od-form-span">
              <span>Banner image URL (optional)</span>
              <input className="od-input" type="url" maxLength={2048} value={form.bannerUrl} onChange={updateField('bannerUrl')} />
            </label>
          </div>

          {previewing && (
            <section className="od-opportunity-preview" aria-label="Opportunity preview">
              {form.bannerUrl && <img className="od-preview-banner" src={form.bannerUrl} alt="" />}
              <p className="od-preview-eyebrow">Preview · {form.type} · {form.category}</p>
              <h3>{form.title}</h3>
              <p className="od-preview-description">{form.description}</p>
              <dl className="od-preview-meta">
                <div><dt>Eligibility</dt><dd>{form.eligibility || 'Open to eligible applicants'}</dd></div>
                <div><dt>Location</dt><dd>{form.locationType}{form.location ? ` · ${form.location}` : ''}</dd></div>
                <div><dt>Start</dt><dd>{form.startDate ? new Date(form.startDate).toLocaleString() : 'Not set'}</dd></div>
                <div><dt>Deadline</dt><dd>{form.applicationDeadline ? new Date(form.applicationDeadline).toLocaleString() : 'Not set'}</dd></div>
                <div><dt>Application</dt><dd>{form.applicationMethod === 'external' ? form.applicationUrl : 'Internal intake unavailable'}</dd></div>
              </dl>
            </section>
          )}

          <div className="od-opportunity-actions">
            {previewing ? (
              <>
                <button type="button" className="od-btn od-btn-primary" disabled={saving} onClick={() => save('published')}>{saving ? 'Publishing...' : 'Confirm and publish'}</button>
                <button type="button" className="od-btn" onClick={() => setPreviewing(false)}>Back to edit</button>
              </>
            ) : (
              <>
                <button type="button" className="od-btn od-btn-primary" onClick={startPreview}>Preview and publish</button>
                <button type="button" className="od-btn" disabled={saving} onClick={() => save('draft')}>{saving ? 'Saving...' : 'Save draft'}</button>
                {editingId && <button type="button" className="od-btn" onClick={resetForm}>Cancel</button>}
              </>
            )}
          </div>
        </section>

        <section className="od-card od-opportunity-list">
          <div className="od-opportunity-list-head">
            <div>
              <h2 className="od-card-title">Manage opportunities</h2>
              <p className="od-card-sub">Filter by lifecycle status.</p>
            </div>
            <div className="od-status-filters" aria-label="Filter opportunities by status">
              {statusFilters.map((filter) => (
                <button
                  type="button"
                  key={filter.value}
                  className={`od-status-filter${statusFilter === filter.value ? ' is-active' : ''}`}
                  aria-pressed={statusFilter === filter.value}
                  onClick={() => setStatusFilter(filter.value)}
                >
                  {filter.label} ({filter.value === 'all'
                    ? events.length
                    : events.filter((event) => visibleStatus(event.status) === filter.value).length})
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="od-list-loading"><Spinner label="Loading opportunities..." /></div>
          ) : filteredEvents.length === 0 ? (
            <p className="od-card-sub od-list-empty">No {statusFilter === 'all' ? '' : `${statusFilter} `}opportunities.</p>
          ) : (
            <div className="od-opportunity-items">
              {filteredEvents.map((event) => (
                <article key={event.id} className="od-opportunity-item">
                  <div className="od-opportunity-item-heading">
                    <div>
                      <h3>{event.title}</h3>
                      <p className="od-card-sub">{event.category} · {visibleStatus(event.status)}</p>
                    </div>
                    <div className="od-opportunity-item-actions">
                      <button type="button" className="od-btn" disabled={saving} onClick={() => edit(event)}>Edit</button>
                      {['published', 'active'].includes(event.status) && (
                        <>
                          <button type="button" className="od-btn" disabled={saving} onClick={() => updateStatus(event, 'closed')}>Close</button>
                          <button type="button" className="od-btn" disabled={saving} onClick={() => updateStatus(event, 'draft')}>Unpublish</button>
                        </>
                      )}
                      {event.status === 'closed' && (
                        <button type="button" className="od-btn" disabled={saving} onClick={() => updateStatus(event, 'archived')}>Archive</button>
                      )}
                      <button type="button" className="od-btn" disabled={saving} onClick={() => removeEvent(event)}>Delete</button>
                    </div>
                  </div>
                  <p className="od-opportunity-summary">{event.description}</p>
                  <p className="od-card-sub">
                    {event.startDate || event.eventDate ? `Starts ${new Date(event.startDate || event.eventDate).toLocaleString()}` : 'Start date not set'}
                    {event.applicationDeadline || event.deadline
                      ? ` · Deadline ${new Date(event.applicationDeadline || event.deadline).toLocaleString()}`
                      : ''}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
