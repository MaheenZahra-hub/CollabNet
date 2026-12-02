import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import { useAuth } from '../../../context/authContext';
import { getStudentFirestoreDoc } from '../../../services/studentService';
import {
  generateCareerRoadmapRequest,
  fetchSavedRoadmaps,
  updateSavedRoadmapProgress,
} from '../../../services/aiService';
import SubPageHeader from '../../student/components/SubPageHeader';
import { SubPageGridSkeleton } from '../../student/components/SubPageEmptyState';
import CareerDiscoveryQuiz from '../components/CareerDiscoveryQuiz';
import CareerPathSelector from '../components/CareerPathSelector';
import SkillGapGraph from '../components/SkillGapGraph';
import MilestoneChecklist, {
  buildPreservedCompletedKeys,
} from '../components/MilestoneChecklist';

const QUIZ_OPEN_KEY_PREFIX = 'collabnet_career_quiz_open_v2';

const DEFAULT_RECOMMENDATIONS = [
  {
    domain: 'Full-Stack Software Engineer',
    fitScore: 90,
    matchExplanation:
      'Strong alignment with end-to-end web development, APIs, databases, and collaborative software builds.',
    relevantStrengths: ['JavaScript', 'React', 'Problem Solving'],
    skillGaps: ['System Design', 'Cloud Deployment'],
    nextStep: 'Select this domain, pick your skill level, and generate your roadmap.',
  },
  {
    domain: 'AI / Machine Learning Engineer',
    fitScore: 86,
    matchExplanation:
      'Great fit if you enjoy data workflows, applied AI features, and building intelligent applications.',
    relevantStrengths: ['Python', 'Analytical Thinking'],
    skillGaps: ['Model Evaluation', 'Applied LLM Workflows'],
    nextStep: 'Select this domain, pick your skill level, and generate your roadmap.',
  },
  {
    domain: 'Product & UI/UX Designer',
    fitScore: 82,
    matchExplanation:
      'Well suited for structuring user flows, wireframes, design systems, and accessible interfaces.',
    relevantStrengths: ['User Empathy', 'Visual Structure'],
    skillGaps: ['Design Systems', 'Usability Testing'],
    nextStep: 'Select this domain, pick your skill level, and generate your roadmap.',
  },
];

const ROADMAP_TRACKS = {
  fullstack: {
    label: 'Full-Stack Software Engineer',
    summary:
      'Master modern frontend architecture, REST/real-time APIs, relational & document databases, and cloud deployment.',
    recommendedSkills: [
      'React',
      'JavaScript',
      'Node.js',
      'Express',
      'MySQL',
      'MongoDB',
      'Firebase',
      'Git',
    ],
    phases: [
      {
        id: 'fs-1',
        phase: 'Phase 01 • Foundation',
        title: 'Component Architecture & State Management',
        duration: 'Weeks 1–3',
        tasks: [
          'Build modular React views with reusable layout shells and accessible form validation.',
          'Implement client-side routing with role-based route guards and protected layouts.',
        ],
      },
      {
        id: 'fs-2',
        phase: 'Phase 02 • Backend & Data',
        title: 'API Design, Auth & Database Security',
        duration: 'Weeks 4–6',
        tasks: [
          'Design normalized relational schemas or Firestore document collections with strict security rules.',
          'Implement JWT / Firebase token verification and structured error handling.',
        ],
      },
      {
        id: 'fs-3',
        phase: 'Phase 03 • Production Capstone',
        title: 'Team Collaboration & Deployed Showcase',
        duration: 'Weeks 7–10',
        tasks: [
          'Collaborate via Git feature branches, pull request reviews, and CI checks.',
          'Deploy a live full-stack application and publish it to your CollabNet Portfolio.',
        ],
      },
    ],
  },
  ai: {
    label: 'AI / Machine Learning Engineer',
    summary:
      'Transition from Python data manipulation to applied LLM workflows, evaluation pipelines, and intelligent web apps.',
    recommendedSkills: [
      'Python',
      'NumPy',
      'Pandas',
      'Machine Learning',
      'REST APIs',
      'React',
      'Firebase',
    ],
    phases: [
      {
        id: 'ai-1',
        phase: 'Phase 01 • Core Toolkit',
        title: 'Data Pipelines & Classical ML',
        duration: 'Weeks 1–3',
        tasks: [
          'Clean, vectorize, and visualize structured datasets with NumPy, Pandas, and Matplotlib.',
          'Benchmark classification/regression models with cross-validation metrics.',
        ],
      },
      {
        id: 'ai-2',
        phase: 'Phase 02 • Applied AI & Agents',
        title: 'Prompt Engineering, RAG & Structured Outputs',
        duration: 'Weeks 4–6',
        tasks: [
          'Build retrieval-augmented workflows over domain documents with schema-validated JSON responses.',
          'Integrate AI endpoints into an interactive frontend interface.',
        ],
      },
      {
        id: 'ai-3',
        phase: 'Phase 03 • Capstone Build',
        title: 'End-to-End AI Product Prototype',
        duration: 'Weeks 7–10',
        tasks: [
          'Ship an AI-assisted student or domain tool with latency and fallback handling.',
          'Document architecture and evaluation results in your portfolio.',
        ],
      },
    ],
  },
  uiux: {
    label: 'Product & UI/UX Designer',
    summary:
      'Design accessible, high-contrast user interfaces from user research and wireframes to interactive Figma prototypes.',
    recommendedSkills: [
      'Figma',
      'UI/UX Design',
      'Wireframing',
      'Design Systems',
      'HTML',
      'CSS',
      'React',
    ],
    phases: [
      {
        id: 'ux-1',
        phase: 'Phase 01 • Research & Flows',
        title: 'Information Architecture & User Journeys',
        duration: 'Weeks 1–3',
        tasks: [
          'Conduct user task audits and map end-to-end onboarding and dashboard flows.',
          'Draft low-fidelity wireframes validating layout hierarchy and navigation.',
        ],
      },
      {
        id: 'ux-2',
        phase: 'Phase 02 • Design Systems',
        title: 'Tokens, Typography & Responsive Grids',
        duration: 'Weeks 4–6',
        tasks: [
          'Standardize color palettes, spacing scales, badges, and empty-state patterns.',
          'Verify WCAG AA color contrast and keyboard focus states across breakpoints.',
        ],
      },
      {
        id: 'ux-3',
        phase: 'Phase 03 • Handoff & Case Study',
        title: 'Interactive Prototype & Developer Handoff',
        duration: 'Weeks 7–10',
        tasks: [
          'Partner with student developers on a CollabNet project to ship your UI live.',
          'Publish a before/after UI/UX case study to your portfolio.',
        ],
      },
    ],
  },
};

function mapDomainToPresetTrackKey(domainText = '') {
  const lower = String(domainText).toLowerCase();
  if (lower.includes('ai') || lower.includes('machine learning') || lower.includes('data')) {
    return 'ai';
  }
  if (lower.includes('ui') || lower.includes('ux') || lower.includes('design') || lower.includes('product')) {
    return 'uiux';
  }
  return 'fullstack';
}

function extractRoadmapPlan(responseData) {
  if (!responseData || typeof responseData !== 'object') return null;
  const plan =
    responseData.roadmap && typeof responseData.roadmap === 'object'
      ? responseData.roadmap
      : responseData;
  const phases = Array.isArray(plan.phases) ? plan.phases : [];
  if (!plan.targetRole && !plan.estimatedDuration && phases.length === 0) {
    return null;
  }
  return {
    targetRole: plan.targetRole || '',
    summary: plan.summary || responseData.summary || '',
    estimatedDuration: plan.estimatedDuration || '',
    phases,
  };
}

function buildStepsMapFromKeys(completedKeys = []) {
  const next = {};
  if (!Array.isArray(completedKeys)) return next;
  for (const key of completedKeys) {
    if (typeof key === 'string' && key.trim()) {
      next[key] = true;
    }
  }
  return next;
}

export default function CareerRoadmap() {
  const { user, currentUser } = useAuth();
  const activeUser = user || currentUser;
  const quizOpenKey = `${QUIZ_OPEN_KEY_PREFIX}_${activeUser?.uid || 'guest'}`;
  const selectorRef = useRef(null);

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTrack, setSelectedTrack] = useState('fullstack');
  const [completedSteps, setCompletedSteps] = useState({});
  const [showQuiz, setShowQuiz] = useState(() => {
    try {
      return window.localStorage.getItem(quizOpenKey) === 'true';
    } catch {
      return false;
    }
  });
  const [quizResult, setQuizResult] = useState(null);
  const [savedRoadmaps, setSavedRoadmaps] = useState([]);
  const [activeRoadmapId, setActiveRoadmapId] = useState(null);
  const [activeRoadmapRequest, setActiveRoadmapRequest] = useState(null);
  const [generatedRoadmapData, setGeneratedRoadmapData] = useState(null);
  const [isGeneratingRoadmap, setIsGeneratingRoadmap] = useState(false);
  const [isSavingProgress, setIsSavingProgress] = useState(false);
  const [roadmapError, setRoadmapError] = useState('');

  useEffect(() => {
    try {
      if (showQuiz) {
        window.localStorage.setItem(quizOpenKey, 'true');
      } else {
        window.localStorage.removeItem(quizOpenKey);
      }
    } catch {
      // Ignore storage errors
    }
  }, [quizOpenKey, showQuiz]);

  useEffect(() => {
    let mounted = true;

    async function loadProfileAndSavedRoadmaps() {
      if (!activeUser?.uid) {
        if (mounted) {
          setSavedRoadmaps([]);
          setActiveRoadmapId(null);
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        const [docData, savedRes] = await Promise.all([
          getStudentFirestoreDoc(activeUser.uid),
          fetchSavedRoadmaps().catch(() => null),
        ]);

        if (!mounted) return;
        setProfile(docData);

        const list = Array.isArray(savedRes?.roadmaps) ? savedRes.roadmaps : [];
        setSavedRoadmaps(list);

        if (list.length > 0) {
          const latest = list[0];
          setActiveRoadmapId(latest.id);
          setGeneratedRoadmapData({
            roadmap: latest.roadmap,
            cached: true,
            roadmapId: latest.id,
            savedRoadmap: latest,
          });
          setActiveRoadmapRequest({
            source: latest.inputs?.source || 'custom',
            careerDomain:
              latest.inputs?.careerDomain || latest.inputs?.targetRole || latest.title,
            skillLevel: latest.inputs?.skillLevel || 'intermediate',
          });
          setCompletedSteps(buildStepsMapFromKeys(latest.progress?.completedKeys));

          const matchedPreset = mapDomainToPresetTrackKey(
            latest.inputs?.careerDomain || latest.inputs?.targetRole || latest.title
          );
          if (ROADMAP_TRACKS[matchedPreset]) {
            setSelectedTrack(matchedPreset);
          }
        }
      } catch (err) {
        console.error('Failed to load profile or roadmaps for Career Roadmap:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadProfileAndSavedRoadmaps();
    return () => {
      mounted = false;
    };
  }, [activeUser?.uid]);

  const track = ROADMAP_TRACKS[selectedTrack] || ROADMAP_TRACKS.fullstack;
  const studentSkills = Array.isArray(profile?.skills) ? profile.skills : [];

  const lowerOwned = studentSkills.map((s) => String(s).toLowerCase());
  const skillComparison = track.recommendedSkills.map((skill) => ({
    name: skill,
    acquired: lowerOwned.includes(skill.toLowerCase()),
  }));

  const recommendations =
    Array.isArray(quizResult?.recommendations) && quizResult.recommendations.length > 0
      ? quizResult.recommendations
      : DEFAULT_RECOMMENDATIONS;

  const roadmapPlan = extractRoadmapPlan(generatedRoadmapData);

  const checklistConfig = roadmapPlan
    ? {
        title:
          roadmapPlan.targetRole ||
          activeRoadmapRequest?.careerDomain ||
          'Career Roadmap',
        summary: roadmapPlan.summary,
        estimatedDuration: roadmapPlan.estimatedDuration,
        skillLevel: activeRoadmapRequest?.skillLevel || '',
        phases: roadmapPlan.phases,
        isSavedRoadmap: Boolean(activeRoadmapId),
      }
    : {
        title: track.label,
        summary: track.summary,
        estimatedDuration: '10 Weeks',
        skillLevel: '',
        phases: track.phases,
        isSavedRoadmap: false,
      };

  const toggleTask = (key) => {
    if (!CareerRoadmap._saveTimer) {
      CareerRoadmap._saveTimer = { current: null };
    }

    const previousSteps = completedSteps;
    const nextSteps = { ...completedSteps, [key]: !completedSteps[key] };

    setCompletedSteps(nextSteps);
    setRoadmapError('');

    if (!activeRoadmapId) {
      return;
    }

    const activeKeys = Object.entries(nextSteps)
      .filter(([, done]) => Boolean(done))
      .map(([k]) => k);

    if (CareerRoadmap._saveTimer.current) {
      clearTimeout(CareerRoadmap._saveTimer.current);
    }

    CareerRoadmap._saveTimer.current = setTimeout(() => {
      setIsSavingProgress(true);
      updateSavedRoadmapProgress(activeRoadmapId, activeKeys)
        .then((res) => {
          if (res?.savedRoadmap) {
            setSavedRoadmaps((items) =>
              items.map((item) => (item.id === res.savedRoadmap.id ? res.savedRoadmap : item))
            );
          }
        })
        .catch((err) => {
          console.error('Failed to persist roadmap progress:', err);
          setCompletedSteps(previousSteps);
          setRoadmapError(
            err instanceof Error && err.message
              ? err.message
              : 'Could not save your roadmap progress update.'
          );
        })
        .finally(() => {
          setIsSavingProgress(false);
        });
    }, 400);
  };

  const handleQuizSuccess = (result, payload) => {
    const recs = Array.isArray(result?.recommendations) ? result.recommendations : [];
    const recommended =
      result?.recommendedTrack ||
      result?.track ||
      (ROADMAP_TRACKS[payload?.answers?.targetCareerTrack]
        ? payload.answers.targetCareerTrack
        : null);

    if (recommended && ROADMAP_TRACKS[recommended]) {
      setSelectedTrack(recommended);
    }

    const rawSummary = result?.summary || result?.analysis;
    setQuizResult({
      recommendedTrack: recommended,
      recommendations: recs,
      summary:
        typeof rawSummary === 'string' && rawSummary.trim()
          ? rawSummary
          : recs.length > 0
          ? `Top match: ${recs[0].domain} (${recs[0].fitScore}/100)`
          : 'Your Career Discovery Quiz responses have been submitted and analyzed.',
    });
    setShowQuiz(false);
  };

  const handleGenerateRoadmap = async (requestPayload, options = {}) => {
    const previousStepsSnapshot = { ...completedSteps };
    setActiveRoadmapRequest(requestPayload);
    setRoadmapError('');
    setIsGeneratingRoadmap(true);

    const matchedPreset = mapDomainToPresetTrackKey(requestPayload.careerDomain);
    if (ROADMAP_TRACKS[matchedPreset]) {
      setSelectedTrack(matchedPreset);
    }

    try {
      const responseData = await generateCareerRoadmapRequest(
        requestPayload,
        profile,
        options
      );
      setGeneratedRoadmapData(responseData || null);

      const newRoadmapId = responseData?.roadmapId || responseData?.savedRoadmap?.id || null;
      if (newRoadmapId) {
        setActiveRoadmapId(newRoadmapId);
      }

      const returnedPhases = responseData?.roadmap?.phases || [];
      const backendKeys = Array.isArray(responseData?.savedRoadmap?.progress?.completedKeys)
        ? responseData.savedRoadmap.progress.completedKeys
        : [];

      const preservedKeys = buildPreservedCompletedKeys(
        returnedPhases,
        previousStepsSnapshot
      );
      const mergedKeys = Array.from(new Set([...backendKeys, ...preservedKeys]));
      setCompletedSteps(buildStepsMapFromKeys(mergedKeys));

      if (newRoadmapId && preservedKeys.length > backendKeys.length) {
        updateSavedRoadmapProgress(newRoadmapId, mergedKeys).catch(() => {});
      }

      if (responseData?.savedRoadmap) {
        const updatedSaved = {
          ...responseData.savedRoadmap,
          progress: {
            ...(responseData.savedRoadmap.progress || {}),
            completedKeys: mergedKeys,
          },
        };
        setSavedRoadmaps((prev) => {
          const filtered = prev.filter((item) => item.id !== updatedSaved.id);
          return [updatedSaved, ...filtered];
        });
      }
    } catch (err) {
      setRoadmapError(
        err instanceof Error ? err.message : 'Unable to generate roadmap right now.'
      );
    } finally {
      setIsGeneratingRoadmap(false);
    }
  };

  const handleRegenerateRoadmap = () => {
    if (!activeRoadmapRequest || isGeneratingRoadmap) return;
    handleGenerateRoadmap(activeRoadmapRequest, {
      forceRegenerate: true,
      replaceRoadmapId: activeRoadmapId,
    });
  };

  const handleEditRoadmapEntry = () => {
    if (selectorRef.current) {
      selectorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectSavedRoadmap = (item) => {
    if (!item) return;
    setActiveRoadmapId(item.id);
    setRoadmapError('');
    setGeneratedRoadmapData({
      roadmap: item.roadmap,
      cached: true,
      roadmapId: item.id,
      savedRoadmap: item,
    });
    const domainLabel =
      item.inputs?.careerDomain || item.inputs?.targetRole || item.title || 'Software Engineer';
    setActiveRoadmapRequest({
      source: item.inputs?.source || 'custom',
      careerDomain: domainLabel,
      skillLevel: item.inputs?.skillLevel || 'intermediate',
    });
    setCompletedSteps(buildStepsMapFromKeys(item.progress?.completedKeys));

    const matchedPreset = mapDomainToPresetTrackKey(domainLabel);
    if (ROADMAP_TRACKS[matchedPreset]) {
      setSelectedTrack(matchedPreset);
    }
  };

  const handleSelectPresetTrack = (trackKey) => {
    setSelectedTrack(trackKey);
    setActiveRoadmapId(null);
    setGeneratedRoadmapData(null);
    setActiveRoadmapRequest(null);
  };

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        <SubPageHeader
          sectionLabel="AI HUB • GUIDED PATHWAY"
          currentPage="Career Roadmap"
          title="Personalized Career Roadmap"
          description="Select a recommended domain or create a custom roadmap, pick your skill level, and track milestone completion."
          actions={
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setShowQuiz((prev) => !prev)}
                className="btn btn-primary sd-focusable"
                style={{ fontSize: '12.5px', fontWeight: 700 }}
              >
                {showQuiz ? 'Back to Roadmap' : 'Discover My Career'}
              </button>

              <Link
                to="/student-onboarding"
                className="sd-focusable"
                style={{
                  padding: '10px 16px',
                  borderRadius: '10px',
                  border: '1px solid var(--blue-border)',
                  backgroundColor: 'var(--blue-light)',
                  color: 'var(--blue-dark)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                }}
              >
                Update Profile Skills
              </Link>
            </div>
          }
        />

        {quizResult && !showQuiz && (
          <section
            className="sd-card"
            style={{
              padding: '16px 20px',
              border: '1px solid var(--blue-border)',
              backgroundColor: 'var(--blue-light)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  color: 'var(--blue-dark)',
                  letterSpacing: '0.04em',
                }}
              >
                CAREER DISCOVERY QUIZ COMPLETED
              </span>
              <p
                style={{
                  margin: '4px 0 0 0',
                  fontSize: '13px',
                  color: 'var(--dark-gray)',
                  lineHeight: 1.5,
                }}
              >
                {quizResult.summary}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowQuiz(true)}
              className="btn btn-outline"
              style={{ fontSize: '12px', backgroundColor: 'var(--white)' }}
            >
              Retake Quiz
            </button>
          </section>
        )}

        {showQuiz ? (
          <CareerDiscoveryQuiz
            userId={activeUser?.uid}
            initialSkills={studentSkills}
            profile={profile}
            onSuccess={handleQuizSuccess}
          />
        ) : (
          <>
            <div ref={selectorRef}>
              <CareerPathSelector
                recommendations={recommendations}
                userId={activeUser?.uid || null}
                isSubmitting={isGeneratingRoadmap}
                onGenerateRoadmap={handleGenerateRoadmap}
              />
            </div>

            {savedRoadmaps.length > 0 && (
              <section
                aria-label="Saved roadmaps"
                className="sd-card"
                style={{
                  padding: '14px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--gray)' }}>
                    SAVED ROADMAPS:
                  </span>
                  {savedRoadmaps.map((item) => {
                    const isCurrent = item.id === activeRoadmapId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectSavedRoadmap(item)}
                        className="sd-focusable"
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: isCurrent
                            ? '1px solid var(--blue)'
                            : '1px solid var(--border)',
                          backgroundColor: isCurrent ? 'var(--blue-light)' : 'var(--white)',
                          color: isCurrent ? 'var(--blue-dark)' : 'var(--dark-gray)',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {item.title || item.inputs?.targetRole || 'Saved Roadmap'}
                      </button>
                    );
                  })}
                </div>

                {activeRoadmapRequest && (
                  <button
                    type="button"
                    onClick={handleRegenerateRoadmap}
                    disabled={isGeneratingRoadmap}
                    className="btn btn-outline"
                    style={{ fontSize: '12px' }}
                  >
                    {isGeneratingRoadmap ? 'Regenerating...' : 'Regenerate Roadmap'}
                  </button>
                )}
              </section>
            )}

            {roadmapError && (
              <div
                role="alert"
                style={{
                  padding: '12px 16px',
                  borderRadius: '12px',
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #FECACA',
                  color: '#991B1B',
                  fontSize: '13px',
                }}
              >
                {roadmapError}
              </div>
            )}

            {activeRoadmapRequest && (
              <section
                className="sd-card"
                style={{
                  padding: '16px 20px',
                  border: '1px solid var(--blue-border)',
                  backgroundColor: 'var(--blue-light)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        color: 'var(--blue-dark)',
                        letterSpacing: '0.04em',
                      }}
                    >
                      ACTIVE ROADMAP REQUEST ({activeRoadmapRequest.source.toUpperCase()})
                    </span>
                    <p
                      style={{
                        margin: '4px 0 0 0',
                        fontSize: '13.5px',
                        fontWeight: 700,
                        color: 'var(--black)',
                      }}
                    >
                      {activeRoadmapRequest.careerDomain} • Level:{' '}
                      {activeRoadmapRequest.skillLevel}
                    </p>
                  </div>

                  {generatedRoadmapData && (
                    <span className="sd-badge sd-badge-blue">
                      {generatedRoadmapData.cached ? 'Loaded from Cache' : 'Roadmap Generated'}
                    </span>
                  )}
                </div>

                {generatedRoadmapData &&
                  typeof generatedRoadmapData === 'object' &&
                  typeof generatedRoadmapData.summary === 'string' &&
                  generatedRoadmapData.summary.trim() && (
                    <p
                      style={{
                        margin: '8px 0 0 0',
                        fontSize: '13px',
                        color: 'var(--dark-gray)',
                        lineHeight: 1.55,
                      }}
                    >
                      {generatedRoadmapData.summary}
                    </p>
                  )}
              </section>
            )}

            <section
              aria-label="Target career tracks"
              className="sd-card"
              style={{
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {Object.entries(ROADMAP_TRACKS).map(([key, item]) => {
                  const isActive = !roadmapPlan && selectedTrack === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectPresetTrack(key)}
                      className="sd-focusable"
                      style={{
                        padding: '8px 16px',
                        borderRadius: '10px',
                        border: isActive ? '1px solid var(--blue)' : '1px solid var(--border)',
                        backgroundColor: isActive ? 'var(--blue)' : 'var(--white)',
                        color: isActive ? '#FFFFFF' : 'var(--dark-gray)',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {savedRoadmaps.length > 0 && !roadmapPlan && (
                <button
                  type="button"
                  onClick={() => handleSelectSavedRoadmap(savedRoadmaps[0])}
                  className="btn btn-outline"
                  style={{ fontSize: '12px' }}
                >
                  Open Saved Roadmap
                </button>
              )}
            </section>

            {loading ? (
              <SubPageGridSkeleton count={3} />
            ) : (
              <div className="sd-grid">
                <div className="sd-col-left">
                  <MilestoneChecklist
                    key={activeRoadmapId || `preset-${selectedTrack}`}
                    title={checklistConfig.title}
                    summary={checklistConfig.summary}
                    estimatedDuration={checklistConfig.estimatedDuration}
                    skillLevel={checklistConfig.skillLevel}
                    phases={checklistConfig.phases}
                    completedSteps={completedSteps}
                    onToggleTask={toggleTask}
                    onRegenerate={activeRoadmapRequest ? handleRegenerateRoadmap : undefined}
                    onEditRoadmap={handleEditRoadmapEntry}
                    isRegenerating={isGeneratingRoadmap}
                    isSavingProgress={isSavingProgress}
                    isSavedRoadmap={checklistConfig.isSavedRoadmap}
                  />
                </div>

                <aside className="sd-col-right" aria-label="Skill readiness analysis">
                  <section className="sd-card" style={{ padding: '22px' }}>
                    <h2 style={{ margin: '0 0 6px 0', fontSize: '15.5px', fontWeight: 700 }}>
                      Skill Gap Analysis
                    </h2>
                    <p
                      style={{
                        margin: '0 0 14px 0',
                        fontSize: '12.5px',
                        color: 'var(--gray)',
                        lineHeight: 1.55,
                      }}
                    >
                      Compared against the {studentSkills.length} skill
                      {studentSkills.length === 1 ? '' : 's'} on your student profile.
                    </p>

                    <SkillGapGraph
                      skills={skillComparison}
                      studentSkills={studentSkills}
                      recommendations={recommendations}
                    />

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        marginTop: '12px',
                      }}
                    >
                      {skillComparison.map((item) => (
                        <div
                          key={item.name}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '9px 12px',
                            borderRadius: '10px',
                            backgroundColor: 'var(--off-white)',
                            border: '1px solid var(--border)',
                            fontSize: '12.5px',
                            fontWeight: 600,
                          }}
                        >
                          <span style={{ color: 'var(--black)' }}>{item.name}</span>
                          <span
                            style={{
                              padding: '2px 9px',
                              borderRadius: '999px',
                              fontSize: '11px',
                              fontWeight: 700,
                              backgroundColor: item.acquired ? '#ECFDF5' : 'var(--blue-light)',
                              color: item.acquired ? '#047857' : 'var(--blue-dark)',
                            }}
                          >
                            {item.acquired ? '✓ On Profile' : 'Recommended'}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div
                      style={{
                        marginTop: '16px',
                        paddingTop: '14px',
                        borderTop: '1px solid #F1F5F9',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      <Link
                        to="/student/projects"
                        className="btn btn-primary"
                        style={{ width: '100%', textAlign: 'center' }}
                      >
                        Start a Practice Project
                      </Link>
                      <Link
                        to="/student/discovery"
                        className="btn btn-outline"
                        style={{ width: '100%', textAlign: 'center' }}
                      >
                        Find Study Teammates
                      </Link>
                    </div>
                  </section>
                </aside>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
