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
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-slate-200">
          Fields of Interest / Domains
        </label>
        <span className="text-xs text-slate-400">{selected.length} selected</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {INTEREST_DOMAINS.map((domain) => {
          const isSelected = selected.includes(domain);
          return (
            <button
              key={domain}
              type="button"
              onClick={() => toggleDomain(domain)}
              aria-pressed={isSelected}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200 shadow-sm'
                  : 'border-slate-700/80 bg-slate-900/60 text-slate-300 hover:border-slate-600 hover:text-white'
              }`}
            >
              {isSelected ? `✓ ${domain}` : domain}
            </button>
          );
        })}
      </div>
    </div>
  );
}