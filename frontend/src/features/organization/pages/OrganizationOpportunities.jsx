import { useEffect, useState } from 'react';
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
  description: '',
  category: '',
  skills: '',
  eventDate: '',
  status: 'draft',
};

export default function OrganizationOpportunities() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyEvent);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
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

  const submit = async (status) => {
    if (form.title.trim().length < 3 || form.description.trim().length < 10 || !form.category) {
      setError('Enter a title, category, and description of at least 10 characters.');
      return;
    }
    setSaving(true);
    setError('');
    const payload = {
      ...form,
      status,
      skills: form.skills.split(',').map((skill) => skill.trim()).filter(Boolean),
    };
    try {
      if (editingId) await updateOrganizationEvent(editingId, payload);
      else await createOrganizationEvent(payload);
      setForm(emptyEvent);
      setEditingId(null);
      setReload((count) => count + 1);
    } catch (saveError) {
      setError(saveError?.message || 'Unable to save the opportunity.');
    } finally {
      setSaving(false);
    }
  };

  const edit = (event) => {
    setEditingId(event.id);
    setForm({
      title: event.title || '',
      description: event.description || '',
      category: event.category || '',
      skills: Array.isArray(event.skills) ? event.skills.join(', ') : '',
      eventDate: event.eventDate || '',
      status: event.status || 'draft',
    });
  };

  const closeEvent = async (event) => {
    try {
      await updateOrganizationEvent(event.id, {
        title: event.title,
        description: event.description,
        category: event.category,
        skills: event.skills || [],
        eventDate: event.eventDate || '',
        status: 'closed',
      });
      setReload((count) => count + 1);
    } catch (closeError) {
      setError(closeError?.message || 'Unable to close the opportunity.');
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

  const groups = {
    active: events.filter((event) => ['published', 'active'].includes(event.status)),
    drafts: events.filter((event) => event.status === 'draft'),
    past: events.filter((event) => ['closed', 'archived'].includes(event.status)),
  };

  return (
    <main className="section-container od-main">
      <div className="od-stack">
        <header className="od-card od-card-head">
          <h1 className="od-card-title">Opportunities</h1>
          <p className="od-card-sub">Create, publish, and manage organization-owned events.</p>
        </header>
        {error && (
          <section className="od-card od-refresh-error" role="alert">
            <p className="od-error-text">{error}</p>
            <button type="button" className="od-btn od-btn-primary" onClick={() => setReload((count) => count + 1)}>Retry</button>
          </section>
        )}
        <section className="od-card" style={{ padding: 24 }}>
          <h2 className="od-card-title">{editingId ? 'Edit opportunity' : 'New opportunity'}</h2>
          <div style={{ display: 'grid', gap: 14, marginTop: 18 }}>
            <input className="od-input" aria-label="Title" placeholder="Opportunity title" value={form.title} maxLength={120} onChange={(event) => setForm({ ...form, title: event.target.value })} />
            <input className="od-input" aria-label="Category" placeholder="Category (Hackathon, Competition, Workshop)" value={form.category} maxLength={60} onChange={(event) => setForm({ ...form, category: event.target.value })} />
            <textarea className="od-input" aria-label="Description" placeholder="Description" rows={5} maxLength={3000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            <input className="od-input" aria-label="Skills" placeholder="Skills, comma separated" value={form.skills} onChange={(event) => setForm({ ...form, skills: event.target.value })} />
            <input className="od-input" aria-label="Event date" type="datetime-local" value={form.eventDate} onChange={(event) => setForm({ ...form, eventDate: event.target.value })} />
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="od-btn od-btn-primary" disabled={saving} onClick={() => submit('published')}>{saving ? 'Saving...' : 'Publish'}</button>
              <button type="button" className="od-btn" style={{ border: '1px solid #cbd5e1' }} disabled={saving} onClick={() => submit('draft')}>Save draft</button>
              {editingId && <button type="button" className="od-btn" onClick={() => { setEditingId(null); setForm(emptyEvent); }}>Cancel</button>}
            </div>
          </div>
        </section>
        {loading ? (
          <div className="od-card" style={{ padding: 48, textAlign: 'center' }}><Spinner label="Loading opportunities..." /></div>
        ) : (
          <div style={{ display: 'grid', gap: 16 }}>
            {Object.entries(groups).map(([group, items]) => (
              <section key={group} className="od-card" style={{ padding: 24 }}>
                <h2 className="od-card-title" style={{ textTransform: 'capitalize' }}>{group} ({items.length})</h2>
                {items.length === 0 ? (
                  <p className="od-card-sub" style={{ marginTop: 14 }}>No {group} opportunities.</p>
                ) : (
                  <div style={{ display: 'grid', gap: 12, marginTop: 14 }}>
                    {items.map((event) => (
                      <article key={event.id} style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                          <div>
                            <h3 style={{ margin: 0, fontSize: 16 }}>{event.title}</h3>
                            <p className="od-card-sub">{event.category} • {event.status}</p>
                          </div>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <button type="button" className="od-btn" onClick={() => edit(event)}>Edit</button>
                            {group !== 'past' && <button type="button" className="od-btn" onClick={() => closeEvent(event)}>Close</button>}
                            <button type="button" className="od-btn" onClick={() => removeEvent(event)}>Delete</button>
                          </div>
                        </div>
                        <p style={{ marginTop: 10, color: '#475569', fontSize: 14 }}>{event.description}</p>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
