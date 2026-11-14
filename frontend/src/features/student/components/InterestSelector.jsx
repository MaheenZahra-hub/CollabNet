import { INTEREST_DOMAINS } from '../../../utils/constants';

export default function InterestSelector({ selected = [], onChange }) {
  const toggleDomain = (domain) => {
    if (selected.includes(domain)) {
      onChange(selected.filter((item) => item !== domain));
    } else {
      onChange([...selected, domain]);
    }
  };

  return (
    <div className="form-group">
      <div className="onboarding-label-row">
        <label>Fields of Interest / Domains</label>
        <span className="onboarding-counter">{selected.length} selected</span>
      </div>

      <div className="domain-pills-grid">
        {INTEREST_DOMAINS.map((domain) => {
          const isSelected = selected.includes(domain);
          return (
            <button
              key={domain}
              type="button"
              onClick={() => toggleDomain(domain)}
              aria-pressed={isSelected}
              className={`domain-pill ${isSelected ? 'is-selected' : ''}`}
            >
              {isSelected ? `✓ ${domain}` : domain}
            </button>
          );
        })}
      </div>
    </div>
  );
}