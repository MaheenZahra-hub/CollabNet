export default function SubPageFilterBar({
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Search...',
  tabs = [],
  activeTab,
  onTabChange,
  sortOptions = [],
  sortValue,
  onSortChange,
  rightExtra,
}) {
  return (
    <section
      aria-label="Filter and search controls"
      className="sd-card"
      style={{
        padding: '16px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      {/* Top Row: Search Input + Sort Dropdown */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 280px', minWidth: '220px' }}>
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--gray)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: '13px',
              top: '50%',
              transform: 'translateY(-50%)',
              pointerEvents: 'none',
            }}
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            style={{
              width: '100%',
              height: '40px',
              padding: '0 14px 0 38px',
              borderRadius: '10px',
              border: '1px solid var(--border)',
              backgroundColor: 'var(--off-white)',
              fontSize: '13px',
              color: 'var(--black)',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {rightExtra}

          {sortOptions.length > 0 && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 600, color: 'var(--gray)' }}>
              <span>Sort:</span>
              <select
                value={sortValue}
                onChange={(e) => onSortChange(e.target.value)}
                style={{
                  height: '38px',
                  padding: '0 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--white)',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  color: 'var(--dark-gray)',
                  cursor: 'pointer',
                }}
              >
                {sortOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {/* Bottom Row: Filter Pills */}
      {tabs.length > 0 && (
        <div
          role="tablist"
          aria-label="Status and category filters"
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '6px',
            paddingTop: '12px',
            borderTop: '1px solid #F1F5F9',
          }}
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(tab.id)}
                className="sd-focusable"
                style={{
                  padding: '6px 14px',
                  borderRadius: '999px',
                  border: isActive ? '1px solid var(--blue)' : '1px solid var(--border)',
                  backgroundColor: isActive ? 'var(--blue-light)' : 'var(--white)',
                  color: isActive ? 'var(--blue-dark)' : 'var(--gray)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.15s ease',
                }}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    style={{
                      padding: '1px 7px',
                      borderRadius: '999px',
                      fontSize: '10.5px',
                      backgroundColor: isActive ? 'var(--blue)' : '#F1F5F9',
                      color: isActive ? '#FFFFFF' : 'var(--dark-gray)',
                    }}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}