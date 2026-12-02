/**
 * @file RoleToggle.jsx
 * @description Visual card selector allowing users to choose between Student and Organization accounts.
 */

import { Building2, GraduationCap } from 'lucide-react';

const ROLE_OPTIONS = [
  {
    value: 'student',
    title: 'Student',
    subtitle: 'Join with your university email, showcase skills, and find project teammates.',
    icon: GraduationCap,
  },
  {
    value: 'organization',
    title: 'Organization',
    subtitle: 'Register a campus society, startup, or clinic to publish events and opportunities.',
    icon: Building2,
  },
];

export default function RoleToggle({ value, onChange, disabled = false }) {
  return (
    <div
      role="radiogroup"
      aria-label="Select account type"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '14px',
        marginBottom: '8px',
      }}
    >
      {ROLE_OPTIONS.map((option) => {
        const Icon = option.icon;
        const selected = value === option.value;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: '8px',
              padding: '16px',
              borderRadius: '14px',
              border: selected ? '2px solid #2563eb' : '1.5px solid #cbd5e1',
              backgroundColor: selected ? '#eff6ff' : '#ffffff',
              textAlign: 'left',
              cursor: disabled ? 'not-allowed' : 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%' }}>
              <span
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: selected ? '#2563eb' : '#f1f5f9',
                  color: selected ? '#ffffff' : '#334155',
                }}
              >
                <Icon size={18} />
              </span>
              <span style={{ fontWeight: 700, fontSize: '15px', color: '#0f172a' }}>
                {option.title}
              </span>
            </div>
            <span style={{ fontSize: '12.5px', lineHeight: 1.45, color: '#475569' }}>
              {option.subtitle}
            </span>
          </button>
        );
      })}
    </div>
  );
}