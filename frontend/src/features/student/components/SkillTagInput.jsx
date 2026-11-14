import { useState } from 'react';
import { SUGGESTED_SKILLS } from '../../../utils/constants';
import { normalizeText } from '../../../utils/formValidation';

export default function SkillTagInput({ skills = [], onChange, error }) {
  const [inputValue, setInputValue] = useState('');

  const addSkill = (rawSkill) => {
    const cleaned = normalizeText(rawSkill.replace(/,/g, ''));
    if (!cleaned || cleaned.length > 40) return;

    const alreadyExists = skills.some(
      (existing) => existing.toLowerCase() === cleaned.toLowerCase()
    );
    if (alreadyExists) {
      setInputValue('');
      return;
    }

    if (skills.length >= 25) return;

    onChange([...skills, cleaned]);
    setInputValue('');
  };

  const removeSkill = (skillToRemove) => {
    onChange(skills.filter((s) => s !== skillToRemove));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (inputValue.trim()) {
        addSkill(inputValue);
      }
    } else if (e.key === 'Backspace' && !inputValue && skills.length > 0) {
      removeSkill(skills[skills.length - 1]);
    }
  };

  const handleChange = (e) => {
    const val = e.target.value;
    if (val.includes(',')) {
      const parts = val.split(',');
      parts.slice(0, -1).forEach((part) => addSkill(part));
      setInputValue(parts[parts.length - 1]);
    } else {
      setInputValue(val);
    }
  };

  const availableSuggestions = SUGGESTED_SKILLS.filter(
    (suggestion) => !skills.some((s) => s.toLowerCase() === suggestion.toLowerCase())
  );

  return (
    <div className="form-group">
      <div className="onboarding-label-row">
        <label htmlFor="skill-tag-input">
          Technical Skills <span className="onboarding-required">*</span>
        </label>
        <span className={`onboarding-counter ${skills.length >= 3 ? 'is-valid' : 'is-warn'}`}>
          {skills.length} / 3 minimum added
        </span>
      </div>

      <div className={`skill-box ${error ? 'field-invalid' : ''}`}>
        {skills.map((skill) => (
          <span key={skill} className="skill-chip">
            {skill}
            <button
              type="button"
              onClick={() => removeSkill(skill)}
              aria-label={`Remove ${skill}`}
              className="skill-chip-remove"
            >
              ×
            </button>
          </span>
        ))}

        <input
          id="skill-tag-input"
          type="text"
          value={inputValue}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            if (inputValue.trim()) addSkill(inputValue);
          }}
          placeholder={
            skills.length === 0
              ? 'Type a skill (e.g., React) and press Enter or comma...'
              : 'Add another skill...'
          }
          className="skill-inline-input"
        />
      </div>

      {availableSuggestions.length > 0 && (
        <div className="skill-suggestions">
          <span className="skill-suggestions-label">Quick add:</span>
          {availableSuggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addSkill(suggestion)}
              className="skill-suggestion-pill"
            >
              + {suggestion}
            </button>
          ))}
        </div>
      )}

      {error && (
        <small className="field-error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}