import { useState } from 'react';

export default function PortfolioItemModal({ isOpen, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Web Application');
  const [description, setDescription] = useState('');
  const [techStackText, setTechStackText] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Project title and description are required.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const techStack = techStackText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await onSave({
        id: `item_${Date.now()}`,
        title: title.trim(),
        category,
        description: description.trim(),
        techStack,
        repoUrl: repoUrl.trim(),
        liveUrl: liveUrl.trim(),
        createdAt: new Date().toISOString(),
      });

      setTitle('');
      setCategory('Web Application');
      setDescription('');
      setTechStackText('');
      setRepoUrl('');
      setLiveUrl('');
      onClose();
    } catch (err) {
      console.error('Failed to add portfolio item:', err);
      setError('Could not save portfolio item. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="portfolio-modal-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        className="sd-card"
        style={{
          width: '100%',
          maxWidth: '520px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '26px',
          boxShadow: '0 24px 48px rgba(15, 23, 42, 0.18)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}
        >
          <div>
            <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--blue)' }}>
              PORTFOLIO SHOWCASE
            </span>
            <h2 id="portfolio-modal-title" style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}>
              Add Portfolio Item
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              border: 'none',
              background: 'transparent',
              fontSize: '20px',
              color: 'var(--gray)',
              cursor: 'pointer',
            }}
          >
            ×
          </button>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              marginBottom: '12px',
              padding: '10px 14px',
              borderRadius: '10px',
              backgroundColor: '#FFF1F2',
              border: '1px solid #FECDD3',
              color: '#9F1239',
              fontSize: '12.5px',
              fontWeight: 600,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="form-group">
            <label htmlFor="pf-title">Project / Achievement Title *</label>
            <input
              id="pf-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Virtual Memory & Page Replacement Simulator"
            />
          </div>

          <div className="form-group">
            <label htmlFor="pf-category">Category</label>
            <select
              id="pf-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="Web Application">Web Application</option>
              <option value="AI / Machine Learning">AI / Machine Learning</option>
              <option value="Systems / Compiler">Systems / Compiler</option>
              <option value="UI/UX Case Study">UI/UX Case Study</option>
              <option value="Hackathon / Research">Hackathon / Research</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="pf-desc">Summary &amp; Key Outcomes *</label>
            <textarea
              id="pf-desc"
              rows={3}
              required
              style={{ minHeight: '88px' }}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Highlight what you built, your technical role, and measurable outcomes..."
            />
          </div>

          <div className="form-group">
            <label htmlFor="pf-stack">Tech Stack (comma-separated)</label>
            <input
              id="pf-stack"
              type="text"
              value={techStackText}
              onChange={(e) => setTechStackText(e.target.value)}
              placeholder="React, Vite, Node.js, Firebase"
            />
          </div>

          <div className="onboarding-grid-2">
            <div className="form-group">
              <label htmlFor="pf-repo">GitHub Repository URL</label>
              <input
                id="pf-repo"
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/username/repo"
              />
            </div>

            <div className="form-group">
              <label htmlFor="pf-live">Live Demo / Figma URL</label>
              <input
                id="pf-live"
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://your-demo.app"
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
            <button
              type="button"
              onClick={onClose}
              className="btn btn-outline"
              style={{ cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary"
              style={{ cursor: 'pointer' }}
            >
              {saving ? 'Saving...' : 'Add to Portfolio'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}