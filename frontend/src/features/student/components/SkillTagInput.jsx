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
      e.preventDefault(); // Prevents accidental form submission & trailing comma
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
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label htmlFor="skill-tag-input" className="block text-sm font-medium text-slate-200">
          Technical Skills <span className="text-rose-400">*</span>
        </label>
        <span
          className={`text-xs font-medium ${
            skills.length >= 3 ? 'text-emerald-400' : 'text-amber-400'
          }`}
        >
          {skills.length} / 3 minimum added
        </span>
      </div>

      {/* Tag Container + Input */}
      <div
        className={`flex flex-wrap items-center gap-2 rounded-xl border bg-slate-900/70 p-2.5 transition focus-within:ring-2 ${
          error
            ? 'border-rose-500/70 focus-within:ring-rose-500/30'
            : 'border-slate-700/80 focus-within:border-indigo-500 focus-within:ring-indigo-500/20'
        }`}
      >
        {skills.map((skill) => (
          <span
            key={skill}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-200"
          >
            {skill}
            <button
              type="button"
              onClick={() => removeSkill(skill)}
              aria-label={`Remove ${skill}`}
              className="rounded-full p-0.5 text-indigo-300 transition hover:bg-indigo-500/30 hover:text-white"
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
          className="min-w-[200px] flex-1 bg-transparent px-1.5 py-1 text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
        />
      </div>

      {/* Interactive Suggestion Pills */}
      {availableSuggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">Quick add:</span>
          {availableSuggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addSkill(suggestion)}
              className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-indigo-500/50 hover:bg-indigo-500/15 hover:text-indigo-200"
            >
              + {suggestion}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="text-xs text-rose-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}