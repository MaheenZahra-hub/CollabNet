import { useState, useEffect } from 'react';
import AIRecommendationCard from './AIRecommendationCard';
import { buildRoadmapRequest } from '../utils/careerPathRequest';

const SKILL_LEVEL_OPTIONS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

export default function CareerPathSelector({
  recommendations = [],
  userId = null,
  defaultMode = 'recommended',
  isSubmitting = false,
  onGenerateRoadmap,
}) {
  const topThree = Array.isArray(recommendations) ? recommendations.slice(0, 3) : [];

  const [mode, setMode] = useState(
    defaultMode === 'custom' || topThree.length === 0 ? 'custom' : 'recommended'
  );
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [customDomain, setCustomDomain] = useState('');
  const [skillLevel, setSkillLevel] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (topThree.length > 0 && defaultMode !== 'custom') {
      setMode('recommended');
      setSelectedIndex(null);
    } else if (topThree.length === 0) {
      setMode('custom');
      setSelectedIndex(null);
    }
  }, [recommendations, defaultMode, topThree.length]);

  const activeRec =
    mode === 'recommended' && selectedIndex !== null
      ? topThree[selectedIndex] || null
      : null;

  const handleSelectRecommendation = (index) => {
    setMode('recommended');
    setSelectedIndex(index);
    setErrors((prev) => ({ ...prev, careerDomain: undefined }));
  };

  const handleOpenCustomPath = () => {
    setMode('custom');
    setSelectedIndex(null);
    setErrors((prev) => ({ ...prev, careerDomain: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const rawInput =
      mode === 'custom'
        ? {
            source: 'custom',
            careerDomain: customDomain,
            skillLevel,
            userId,
          }
        : {
            source: 'recommended',
            careerDomain: activeRec?.domain || '',
            skillLevel,
            fitScore: activeRec?.fitScore ?? null,
            matchExplanation: activeRec?.matchExplanation || '',
            userId,
          };

    const result = buildRoadmapRequest(rawInput);

    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    if (typeof onGenerateRoadmap === 'function') {
      onGenerateRoadmap(result.request);
    }
  };

  return (
    <section
      className="sd-card"
      style={{ padding: '22px' }}
      aria-label="Career Path Selection"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            paddingBottom: '14px',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--blue)',
                letterSpacing: '0.04em',
              }}
            >
              ROADMAP SETUP
            </span>
            <h2
              style={{
                margin: '2px 0 0 0',
                fontSize: '17px',
                fontWeight: 800,
                color: 'var(--black)',
              }}
            >
              {mode === 'custom'
                ? 'Create Custom Career Roadmap'
                : 'Select a Recommended Career Domain'}
            </h2>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {topThree.length > 0 && mode === 'custom' && (
              <button
                type="button"
                onClick={() => {
                  setMode('recommended');
                  setErrors((prev) => ({ ...prev, careerDomain: undefined }));
                }}
                className="btn btn-outline sd-focusable"
                style={{ fontSize: '12px' }}
              >
                View Recommendations
              </button>
            )}

            <button
              type="button"
              onClick={handleOpenCustomPath}
              className={
                mode === 'custom'
                  ? 'btn btn-primary sd-focusable'
                  : 'btn btn-outline sd-focusable'
              }
              style={{ fontSize: '12px' }}
            >
              Create Custom Roadmap
            </button>
          </div>
        </div>

        {/* Recommended Path: Up to 3 Career Recommendations */}
        {mode === 'recommended' && (
          <div style={{ marginTop: '16px' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '14px',
              }}
            >
              {topThree.map((rec, index) => {
                const isSelected = selectedIndex === index;
                return (
                  <div
                    key={`${rec.domain || 'domain'}-${index}`}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      borderRadius: '14px',
                      outline: isSelected ? '2px solid var(--blue)' : 'none',
                    }}
                  >
                    <AIRecommendationCard recommendation={rec} />

                    <div style={{ marginTop: '10px' }}>
                      <button
                        type="button"
                        onClick={() => handleSelectRecommendation(index)}
                        className={
                          isSelected
                            ? 'btn btn-primary sd-focusable'
                            : 'btn btn-outline sd-focusable'
                        }
                        style={{ width: '100%', fontSize: '12.5px' }}
                      >
                        {isSelected ? '✓ Selected Domain' : 'Select This Domain'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {errors.careerDomain && (
              <p
                role="alert"
                style={{
                  margin: '10px 0 0 0',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  color: '#B91C1C',
                }}
              >
                {errors.careerDomain}
              </p>
            )}
          </div>
        )}

        {/* Custom Path: Custom Career Domain Entry */}
        {mode === 'custom' && (
          <div style={{ marginTop: '16px' }}>
            <label
              htmlFor="custom-career-domain-input"
              style={{
                display: 'block',
                fontSize: '12.5px',
                fontWeight: 700,
                color: 'var(--dark-gray)',
                marginBottom: '6px',
              }}
            >
              Career Domain *
            </label>
            <input
              id="custom-career-domain-input"
              type="text"
              value={customDomain}
              placeholder="e.g., Cloud Security Engineer, Data Analyst, Mobile App Developer"
              onChange={(e) => {
                setCustomDomain(e.target.value);
                if (errors.careerDomain) {
                  setErrors((prev) => ({ ...prev, careerDomain: undefined }));
                }
              }}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '10px',
                border: errors.careerDomain
                  ? '1px solid #DC2626'
                  : '1px solid var(--border)',
                backgroundColor: 'var(--white)',
                fontSize: '13px',
                color: 'var(--black)',
                boxSizing: 'border-box',
              }}
            />
            {errors.careerDomain && (
              <p
                role="alert"
                style={{
                  margin: '6px 0 0 0',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  color: '#B91C1C',
                }}
              >
                {errors.careerDomain}
              </p>
            )}
          </div>
        )}

        {/* Shared Skill-Level Selection for Both Flows */}
        <div
          style={{
            marginTop: '18px',
            paddingTop: '16px',
            borderTop: '1px solid #F1F5F9',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '14px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: '1 1 240px', maxWidth: '340px' }}>
            <label
              htmlFor="roadmap-skill-level-select"
              style={{
                display: 'block',
                fontSize: '12.5px',
                fontWeight: 700,
                color: 'var(--dark-gray)',
                marginBottom: '6px',
              }}
            >
              Current Skill Level *
            </label>
            <select
              id="roadmap-skill-level-select"
              value={skillLevel}
              onChange={(e) => {
                setSkillLevel(e.target.value);
                if (errors.skillLevel) {
                  setErrors((prev) => ({ ...prev, skillLevel: undefined }));
                }
              }}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '10px',
                border: errors.skillLevel
                  ? '1px solid #DC2626'
                  : '1px solid var(--border)',
                backgroundColor: 'var(--white)',
                fontSize: '13px',
                color: 'var(--black)',
              }}
            >
              <option value="">Select skill level</option>
              {SKILL_LEVEL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {errors.skillLevel && (
              <p
                role="alert"
                style={{
                  margin: '6px 0 0 0',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  color: '#B91C1C',
                }}
              >
                {errors.skillLevel}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary sd-focusable"
            style={{ fontSize: '13px', fontWeight: 700, padding: '10px 18px' }}
          >
            {isSubmitting ? 'Generating Roadmap...' : 'Generate Roadmap'}
          </button>
        </div>
      </form>
    </section>
  );
}