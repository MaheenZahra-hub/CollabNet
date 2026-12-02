import { useState, useMemo } from 'react';

function slugifyKey(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function normalizeStringList(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        return String(item.title || item.name || item.label || '').trim();
      }
      return '';
    })
    .filter(Boolean);
}

export function normalizeRoadmapPhases(rawPhases = []) {
  if (!Array.isArray(rawPhases)) return [];

  return rawPhases.map((phase, phaseIndex) => {
    const phaseNumber = phase?.phaseNumber ?? phaseIndex + 1;
    const phaseId = String(phase?.id || `phase-${phaseNumber}`).trim();
    const title = String(phase?.title || `Phase ${phaseNumber}`).trim();
    const phaseLabel = String(phase?.phase || `Phase 0${phaseNumber}`).trim();

    const duration =
      typeof phase?.duration === 'string' && phase.duration.trim()
        ? phase.duration.trim()
        : phase?.durationWeeks
        ? `${phase.durationWeeks} ${Number(phase.durationWeeks) === 1 ? 'week' : 'weeks'}`
        : '';

    const topics = normalizeStringList(phase?.topics || phase?.focusTags);
    const learningObjectives = normalizeStringList(
      phase?.learningObjectives || phase?.objectives
    );
    const tools = normalizeStringList(
      phase?.tools || phase?.technologies || phase?.techStack
    );

    const capstoneDeliverable =
      typeof phase?.capstoneDeliverable === 'string' && phase.capstoneDeliverable.trim()
        ? phase.capstoneDeliverable.trim()
        : typeof phase?.deliverable === 'string' && phase.deliverable.trim()
        ? phase.deliverable.trim()
        : typeof phase?.projectIdea === 'string' && phase.projectIdea.trim()
        ? phase.projectIdea.trim()
        : '';

    const rawTaskSource = Array.isArray(phase?.tasks)
      ? phase.tasks
      : Array.isArray(phase?.milestones)
      ? phase.milestones
      : [];

    let tasks = rawTaskSource
      .map((task, taskIndex) => {
        if (typeof task === 'string' && task.trim()) {
          const label = task.trim();
          return {
            key: `${phaseId}::${slugifyKey(label) || `task-${taskIndex}`}`,
            label,
          };
        }
        if (task && typeof task === 'object') {
          const label = String(task.title || task.label || task.description || '').trim();
          if (!label) return null;
          const explicitId = task.id ? String(task.id).trim() : slugifyKey(label);
          return {
            key: `${phaseId}::${explicitId || `task-${taskIndex}`}`,
            label,
          };
        }
        return null;
      })
      .filter(Boolean);

    // Fallback: if an AI-generated phase omitted an explicit tasks array, derive actionable items
    // from its focus tags / capstone deliverable so the student always has trackable milestones.
    if (tasks.length === 0) {
      const derivedItems = [
        ...topics.map((topic) => `Study & practice ${topic}`),
        ...(capstoneDeliverable ? [`Complete deliverable: ${capstoneDeliverable}`] : []),
      ];
      tasks = derivedItems.map((label, taskIndex) => ({
        key: `${phaseId}::${slugifyKey(label) || `task-${taskIndex}`}`,
        label,
      }));
    }

    return {
      id: phaseId,
      phaseNumber,
      phaseLabel,
      title,
      duration,
      topics,
      learningObjectives,
      tools,
      capstoneDeliverable,
      tasks,
    };
  });
}

export function buildPreservedCompletedKeys(newPhases = [], previousCompletedMap = {}) {
  const normalized = normalizeRoadmapPhases(newPhases);
  const validKeys = new Set();
  for (const phase of normalized) {
    for (const task of phase.tasks) {
      validKeys.add(task.key);
    }
  }

  return Object.entries(previousCompletedMap || {})
    .filter(([key, done]) => Boolean(done) && validKeys.has(key))
    .map(([key]) => key);
}

export default function MilestoneChecklist({
  title,
  summary = '',
  estimatedDuration = '',
  skillLevel = '',
  phases = [],
  completedSteps = {},
  onToggleTask,
  onRegenerate,
  onEditRoadmap,
  isRegenerating = false,
  isSavingProgress = false,
  isSavedRoadmap = false,
}) {
  const normalizedPhases = useMemo(() => normalizeRoadmapPhases(phases), [phases]);

  // Expand first phase by default; track user toggles by phase id
  const [expandedMap, setExpandedMap] = useState(() => {
    const firstId = normalizedPhases[0]?.id;
    return firstId ? { [firstId]: true } : {};
  });

  const isPhaseExpanded = (phaseId, index) => {
    if (Object.prototype.hasOwnProperty.call(expandedMap, phaseId)) {
      return Boolean(expandedMap[phaseId]);
    }
    return index === 0;
  };

  const togglePhase = (phaseId, index) => {
    setExpandedMap((prev) => {
      const current = Object.prototype.hasOwnProperty.call(prev, phaseId)
        ? Boolean(prev[phaseId])
        : index === 0;
      return { ...prev, [phaseId]: !current };
    });
  };

  const expandAll = () => {
    const next = {};
    for (const p of normalizedPhases) {
      next[p.id] = true;
    }
    setExpandedMap(next);
  };

  const collapseAll = () => {
    const next = {};
    for (const p of normalizedPhases) {
      next[p.id] = false;
    }
    setExpandedMap(next);
  };

  const { totalTasks, completedTasks, overallPercent, phaseMetrics } = useMemo(() => {
    let total = 0;
    let completed = 0;
    const metrics = {};

    for (const phase of normalizedPhases) {
      const phaseTotal = phase.tasks.length;
      const phaseDone = phase.tasks.filter((t) => Boolean(completedSteps[t.key])).length;
      const phasePercent = phaseTotal > 0 ? Math.round((phaseDone / phaseTotal) * 100) : 0;

      total += phaseTotal;
      completed += phaseDone;
      metrics[phase.id] = {
        total: phaseTotal,
        completed: phaseDone,
        percent: phasePercent,
      };
    }

    return {
      totalTasks: total,
      completedTasks: completed,
      overallPercent: total > 0 ? Math.round((completed / total) * 100) : 0,
      phaseMetrics: metrics,
    };
  }, [normalizedPhases, completedSteps]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Roadmap Overview Card */}
      <section className="sd-card" style={{ padding: '24px' }} aria-label="Roadmap overview">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: '1 1 320px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  color: 'var(--blue)',
                  letterSpacing: '0.04em',
                }}
              >
                {isSavedRoadmap ? 'SAVED CAREER ROADMAP' : 'GUIDED TRACK OVERVIEW'}
              </span>
              {skillLevel && (
                <span className="sd-badge sd-badge-slate" style={{ textTransform: 'capitalize' }}>
                  {skillLevel}
                </span>
              )}
              {estimatedDuration && (
                <span className="sd-badge sd-badge-blue">{estimatedDuration}</span>
              )}
            </div>

            <h2
              style={{
                margin: '6px 0 0 0',
                fontSize: '19px',
                fontWeight: 800,
                color: 'var(--black)',
              }}
            >
              {title || 'Career Roadmap'}
            </h2>

            {summary && (
              <p
                style={{
                  margin: '6px 0 0 0',
                  fontSize: '13.5px',
                  color: 'var(--gray)',
                  lineHeight: 1.6,
                }}
              >
                {summary}
              </p>
            )}
          </div>

          {/* Supported Edit / Regenerate & Expand Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {normalizedPhases.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={expandAll}
                  className="btn btn-outline"
                  style={{ fontSize: '12px', padding: '6px 10px' }}
                >
                  Expand All
                </button>
                <button
                  type="button"
                  onClick={collapseAll}
                  className="btn btn-outline"
                  style={{ fontSize: '12px', padding: '6px 10px' }}
                >
                  Collapse All
                </button>
              </>
            )}

            {typeof onEditRoadmap === 'function' && (
              <button
                type="button"
                onClick={onEditRoadmap}
                className="btn btn-outline"
                style={{ fontSize: '12px', padding: '6px 12px' }}
              >
                Edit Path / Level
              </button>
            )}

            {typeof onRegenerate === 'function' && (
              <button
                type="button"
                onClick={onRegenerate}
                disabled={isRegenerating}
                className="btn btn-outline"
                style={{ fontSize: '12px', padding: '6px 12px' }}
              >
                {isRegenerating ? 'Regenerating...' : 'Regenerate'}
              </button>
            )}
          </div>
        </div>

        {/* Overall Progress Bar */}
        <div style={{ marginTop: '18px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '12px',
              fontWeight: 700,
              marginBottom: '6px',
              gap: '8px',
            }}
          >
            <span style={{ color: 'var(--dark-gray)' }}>
              Overall Progress ({completedTasks} of {totalTasks} tasks completed)
              {isSavingProgress ? ' • Saving...' : ''}
            </span>
            <span style={{ color: 'var(--blue)' }}>{overallPercent}%</span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={overallPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            style={{
              width: '100%',
              height: '9px',
              borderRadius: '999px',
              backgroundColor: 'var(--blue-light)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${overallPercent}%`,
                height: '100%',
                borderRadius: '999px',
                backgroundColor: 'var(--blue)',
                transition: 'width 0.25s ease',
              }}
            />
          </div>
        </div>
      </section>

      {/* Expandable Phases */}
      {normalizedPhases.length === 0 ? (
        <section className="sd-card" style={{ padding: '22px' }}>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--gray)' }}>
            No phases are available for this roadmap yet. Generate or select a roadmap to begin
            tracking milestones.
          </p>
        </section>
      ) : (
        normalizedPhases.map((phase, idx) => {
          const expanded = isPhaseExpanded(phase.id, idx);
          const stat = phaseMetrics[phase.id] || { total: 0, completed: 0, percent: 0 };
          const isPhaseComplete = stat.total > 0 && stat.completed === stat.total;

          return (
            <section
              key={phase.id}
              className="sd-card"
              style={{
                padding: '20px 22px',
                border: isPhaseComplete
                  ? '1px solid var(--blue-border)'
                  : '1px solid var(--border)',
              }}
            >
              {/* Phase Header (Click to Expand/Collapse) */}
              <button
                type="button"
                onClick={() => togglePhase(phase.id, idx)}
                aria-expanded={expanded}
                className="sd-focusable"
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        color: 'var(--blue)',
                        letterSpacing: '0.04em',
                      }}
                    >
                      {phase.phaseLabel.toUpperCase()}
                    </span>
                    {phase.duration && (
                      <span className="sd-badge sd-badge-slate">{phase.duration}</span>
                    )}
                    {isPhaseComplete && (
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          backgroundColor: '#ECFDF5',
                          color: '#047857',
                        }}
                      >
                        Completed
                      </span>
                    )}
                  </div>

                  <h3
                    style={{
                      margin: '4px 0 0 0',
                      fontSize: '16px',
                      fontWeight: 700,
                      color: 'var(--black)',
                    }}
                  >
                    {phase.title}
                  </h3>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span className="sd-badge sd-badge-blue">
                    {stat.completed}/{stat.total} ({stat.percent}%)
                  </span>
                  <span
                    aria-hidden="true"
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: 'var(--dark-gray)',
                    }}
                  >
                    {expanded ? '▲' : '▼'}
                  </span>
                </div>
              </button>

              {/* Phase Mini Progress Bar */}
              <div
                style={{
                  marginTop: '12px',
                  width: '100%',
                  height: '5px',
                  borderRadius: '999px',
                  backgroundColor: 'var(--off-white)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${stat.percent}%`,
                    height: '100%',
                    borderRadius: '999px',
                    backgroundColor: isPhaseComplete ? '#10B981' : 'var(--blue)',
                    transition: 'width 0.25s ease',
                  }}
                />
              </div>

              {/* Expanded Details: Topics, Objectives, Tools, Deliverable, and Tasks */}
              {expanded && (
                <div
                  style={{
                    marginTop: '16px',
                    paddingTop: '16px',
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                  }}
                >
                  {/* Topics */}
                  {phase.topics.length > 0 && (
                    <div>
                      <span
                        style={{
                          display: 'block',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          color: 'var(--dark-gray)',
                          marginBottom: '6px',
                        }}
                      >
                        Topics & Focus Areas
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {phase.topics.map((topic) => (
                          <span
                            key={topic}
                            style={{
                              padding: '3px 10px',
                              borderRadius: '999px',
                              fontSize: '11.5px',
                              fontWeight: 600,
                              backgroundColor: 'var(--blue-light)',
                              color: 'var(--blue-dark)',
                            }}
                          >
                            {topic}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Learning Objectives (Optional) */}
                  {phase.learningObjectives.length > 0 && (
                    <div>
                      <span
                        style={{
                          display: 'block',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          color: 'var(--dark-gray)',
                          marginBottom: '6px',
                        }}
                      >
                        Learning Objectives
                      </span>
                      <ul
                        style={{
                          margin: 0,
                          paddingLeft: '18px',
                          fontSize: '13px',
                          color: 'var(--dark-gray)',
                          lineHeight: 1.55,
                        }}
                      >
                        {phase.learningObjectives.map((obj) => (
                          <li key={obj}>{obj}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Tools & Technologies (Optional) */}
                  {phase.tools.length > 0 && (
                    <div>
                      <span
                        style={{
                          display: 'block',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          color: 'var(--dark-gray)',
                          marginBottom: '6px',
                        }}
                      >
                        Tools & Technologies
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {phase.tools.map((tool) => (
                          <span key={tool} className="sd-badge sd-badge-slate">
                            {tool}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Capstone Deliverable (Optional) */}
                  {phase.capstoneDeliverable && (
                    <div
                      style={{
                        padding: '10px 14px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--off-white)',
                        border: '1px solid var(--border)',
                        fontSize: '12.5px',
                        color: 'var(--dark-gray)',
                        lineHeight: 1.5,
                      }}
                    >
                      <strong style={{ color: 'var(--black)' }}>Capstone Deliverable:</strong>{' '}
                      {phase.capstoneDeliverable}
                    </div>
                  )}

                  {/* Actionable Tasks / Milestones */}
                  <div>
                    <span
                      style={{
                        display: 'block',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        color: 'var(--dark-gray)',
                        marginBottom: '8px',
                      }}
                    >
                      Milestones & Tasks ({stat.completed} of {stat.total} done)
                    </span>

                    {phase.tasks.length === 0 ? (
                      <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--gray)' }}>
                        No tasks listed for this phase.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {phase.tasks.map((task) => {
                          const isDone = Boolean(completedSteps[task.key]);
                          return (
                            <label
                              key={task.key}
                              style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                justifyContent: 'space-between',
                                gap: '12px',
                                padding: '11px 14px',
                                borderRadius: '11px',
                                border: `1px solid ${
                                  isDone ? 'var(--blue-border)' : 'var(--border)'
                                }`,
                                backgroundColor: isDone ? 'var(--blue-light)' : 'var(--off-white)',
                                cursor: 'pointer',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'flex-start',
                                  gap: '10px',
                                  flex: 1,
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={isDone}
                                  onChange={() => onToggleTask?.(task.key)}
                                  style={{
                                    marginTop: '3px',
                                    accentColor: 'var(--blue)',
                                    width: '16px',
                                    height: '16px',
                                    cursor: 'pointer',
                                  }}
                                />
                                <span
                                  style={{
                                    fontSize: '13px',
                                    lineHeight: 1.5,
                                    color: isDone ? 'var(--blue-dark)' : 'var(--dark-gray)',
                                    textDecoration: isDone ? 'line-through' : 'none',
                                    fontWeight: isDone ? 600 : 500,
                                  }}
                                >
                                  {task.label}
                                </span>
                              </div>

                              <span
                                style={{
                                  flexShrink: 0,
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                  fontSize: '10.5px',
                                  fontWeight: 700,
                                  backgroundColor: isDone ? '#ECFDF5' : 'var(--white)',
                                  color: isDone ? '#047857' : 'var(--gray)',
                                  border: isDone ? 'none' : '1px solid var(--border)',
                                }}
                              >
                                {isDone ? 'Completed' : 'Pending'}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}