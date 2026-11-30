import { useState } from 'react';

export default function CareerQuizQuestionCard({ question, value, error, onChange }) {
  const [customSkill, setCustomSkill] = useState('');

  if (!question) return null;

  const handleSingleSelect = (optionValue) => {
    onChange(question.id, optionValue);
  };

  const handleMultiToggle = (optionValue) => {
    const current = Array.isArray(value) ? value : [];
    if (current.includes(optionValue)) {
      onChange(
        question.id,
        current.filter((item) => item !== optionValue)
      );
      return;
    }
    if (question.maxSelections && current.length >= question.maxSelections) {
      return;
    }
    onChange(question.id, [...current, optionValue]);
  };

  const handleAddSkill = (rawSkill) => {
    const cleaned = String(rawSkill || '').trim();
    if (!cleaned) return;
    const current = Array.isArray(value) ? value : [];
    const exists = current.some((item) => item.toLowerCase() === cleaned.toLowerCase());
    if (!exists) {
      onChange(question.id, [...current, cleaned]);
    }
    setCustomSkill('');
  };

  const handleRemoveSkill = (skillToRemove) => {
    const current = Array.isArray(value) ? value : [];
    onChange(
      question.id,
      current.filter((item) => item !== skillToRemove)
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--black)' }}>
            {question.prompt}
          </h2>
          <span className="sd-badge sd-badge-slate">
            {question.required ? 'Required' : 'Optional'}
          </span>
        </div>
        {question.helper && (
          <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: 'var(--gray)' }}>
            {question.helper}
          </p>
        )}
      </div>

      {question.type === 'single' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '10px',
          }}
        >
          {question.options.map((opt) => {
            const selected = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleSingleSelect(opt.value)}
                className="sd-focusable"
                style={{
                  textAlign: 'left',
                  padding: '13px 15px',
                  borderRadius: '12px',
                  border: `1.5px solid ${selected ? 'var(--blue)' : 'var(--border)'}`,
                  backgroundColor: selected ? 'var(--blue-light)' : 'var(--white)',
                  color: selected ? 'var(--blue-dark)' : 'var(--dark-gray)',
                  fontSize: '13px',
                  fontWeight: selected ? 700 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}

      {question.type === 'multi' && (
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {question.options.map((opt) => {
              const selectedList = Array.isArray(value) ? value : [];
              const selected = selectedList.includes(opt.value);
              const capReached =
                !selected &&
                Boolean(question.maxSelections) &&
                selectedList.length >= question.maxSelections;

              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={capReached}
                  onClick={() => handleMultiToggle(opt.value)}
                  className="sd-focusable"
                  style={{
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: `1.5px solid ${selected ? 'var(--blue)' : 'var(--border)'}`,
                    backgroundColor: selected ? 'var(--blue)' : 'var(--white)',
                    color: selected ? '#FFFFFF' : 'var(--dark-gray)',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    cursor: capReached ? 'not-allowed' : 'pointer',
                    opacity: capReached ? 0.5 : 1,
                    transition: 'all 0.15s ease',
                  }}
                >
                  {selected ? `✓ ${opt.label}` : opt.label}
                </button>
              );
            })}
          </div>
          {question.maxSelections && (
            <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: 'var(--gray)' }}>
              Selected {(Array.isArray(value) ? value.length : 0)} / {question.maxSelections}
            </p>
          )}
        </div>
      )}

      {question.type === 'tags' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              type="text"
              value={customSkill}
              onChange={(e) => setCustomSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSkill(customSkill);
                }
              }}
              placeholder="Type a skill (e.g., MySQL, Express, C++) and press Enter"
              style={{
                flex: '1 1 240px',
                padding: '10px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border)',
                fontSize: '13px',
                backgroundColor: 'var(--white)',
                color: 'var(--black)',
              }}
            />
            <button
              type="button"
              onClick={() => handleAddSkill(customSkill)}
              className="btn btn-outline"
              style={{ padding: '10px 16px', fontSize: '12.5px' }}
            >
              Add Skill
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {(question.suggestedSkills || []).map((skill) => {
              const selectedList = Array.isArray(value) ? value : [];
              const isAdded = selectedList.some(
                (item) => item.toLowerCase() === skill.toLowerCase()
              );
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => (isAdded ? handleRemoveSkill(skill) : handleAddSkill(skill))}
                  className="sd-focusable"
                  style={{
                    padding: '7px 12px',
                    borderRadius: '999px',
                    border: `1px solid ${isAdded ? 'var(--blue)' : 'var(--border)'}`,
                    backgroundColor: isAdded ? 'var(--blue-light)' : 'var(--off-white)',
                    color: isAdded ? 'var(--blue-dark)' : 'var(--dark-gray)',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {isAdded ? `✓ ${skill}` : `+ ${skill}`}
                </button>
              );
            })}
          </div>

          {Array.isArray(value) && value.length > 0 && (
            <div style={{ paddingTop: '6px' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--dark-gray)' }}>
                Selected Skills ({value.length}):
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                {value.map((skill) => (
                  <span
                    key={skill}
                    className="sd-badge sd-badge-blue"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '5px 10px',
                    }}
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label={`Remove ${skill}`}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'inherit',
                        fontWeight: 700,
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            backgroundColor: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#B91C1C',
            fontSize: '12.5px',
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}
    </div>
  );
}