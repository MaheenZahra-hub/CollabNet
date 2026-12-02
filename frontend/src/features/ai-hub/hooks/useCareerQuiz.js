import { useState, useEffect, useCallback } from 'react';
import { CAREER_QUIZ_QUESTIONS, CAREER_QUIZ_VERSION } from '../data/careerQuizQuestions';
import { validateQuizQuestion, validateFullQuiz } from '../utils/careerQuizValidation';
import {
  submitCareerDiscoveryQuiz,
  getCareerDomainRecommendations,
} from '../../../services/aiService';

const DRAFT_STORAGE_PREFIX = 'collabnet_career_quiz_draft_v2';

function buildInitialAnswers(initialSkills = []) {
  const normalizedSkills = Array.isArray(initialSkills)
    ? Array.from(new Set(initialSkills.map((s) => String(s).trim()).filter(Boolean)))
    : [];

  return {
    technicalInterests: [],
    existingSkills: normalizedSkills,
    skillConfidence: '',
    codingComfort: '',
    toolingHabit: '',
    problemSolvingStyle: '',
    domainsOfInterest: [],
    academicSubjects: [],
    debuggingApproach: '',
    systemScopePreference: '',
    practicalExperience: '',
    preferredTeamRole: '',
    workStyle: '',
    learningPreferences: '',
    weeklyCommitment: '',
    targetCareerTrack: '',
    shortTermGoal: '',
    longTermGoals: '',
    careerPriorities: [],
    biggestBlocker: '',
  };
}

function getDraftStorageKey(userId) {
  return `${DRAFT_STORAGE_PREFIX}_${userId || 'guest'}`;
}

export function useCareerQuiz({ userId, initialSkills = [], profile = null, onSuccess }) {
  const storageKey = getDraftStorageKey(userId);
  const questions = CAREER_QUIZ_QUESTIONS;

  const [currentIndex, setCurrentIndex] = useState(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return 0;
      const parsed = JSON.parse(raw);
      const savedIdx = Number(parsed?.currentIndex);
      return Number.isInteger(savedIdx) && savedIdx >= 0 && savedIdx < questions.length
        ? savedIdx
        : 0;
    } catch {
      return 0;
    }
  });

  const [answers, setAnswers] = useState(() => {
    const base = buildInitialAnswers(initialSkills);
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (parsed?.answers && typeof parsed.answers === 'object') {
        return { ...base, ...parsed.answers };
      }
      return base;
    } catch {
      return base;
    }
  });

  const [maxUnlockedIndex, setMaxUnlockedIndex] = useState(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return 0;
      const parsed = JSON.parse(raw);
      const savedMax = Number(parsed?.maxUnlockedIndex);
      const savedIdx = Number(parsed?.currentIndex);
      const highest = Math.max(
        Number.isInteger(savedMax) ? savedMax : 0,
        Number.isInteger(savedIdx) ? savedIdx : 0
      );
      return Math.min(Math.max(highest, 0), questions.length - 1);
    } catch {
      return 0;
    }
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({
          currentIndex,
          maxUnlockedIndex,
          answers,
          updatedAt: new Date().toISOString(),
        })
      );
    } catch {
      // Ignore storage quota or private mode errors
    }
  }, [storageKey, currentIndex, maxUnlockedIndex, answers]);

  const currentQuestion = questions[currentIndex];

  const setQuestionAnswer = useCallback((questionId, value) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
    setErrors((prev) => {
      if (!prev[questionId]) return prev;
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
    setSubmitError('');
  }, []);

  const handleNext = useCallback(() => {
    const message = validateQuizQuestion(currentQuestion, answers[currentQuestion.id]);
    if (message) {
      setErrors((prev) => ({ ...prev, [currentQuestion.id]: message }));
      return;
    }
    if (currentIndex < questions.length - 1) {
      const nextIndex = currentIndex + 1;
      setMaxUnlockedIndex((prev) => Math.max(prev, nextIndex));
      setCurrentIndex(nextIndex);
    }
  }, [answers, currentIndex, currentQuestion, questions.length]);

  const handlePrevious = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setSubmitError('');
    }
  }, [currentIndex]);

  const submitQuiz = useCallback(async () => {
    const check = validateFullQuiz(questions, answers);
    if (!check.isValid) {
      const firstKey = questions[check.firstInvalidIndex].id;
      setErrors({ [firstKey]: check.errors[firstKey] });
      setMaxUnlockedIndex((prev) => Math.max(prev, check.firstInvalidIndex));
      setCurrentIndex(check.firstInvalidIndex);
      setSubmitError('Please answer this required question before submitting.');
      return null;
    }

    setIsSubmitting(true);
    setSubmitError('');

    const payload = {
      quizVersion: CAREER_QUIZ_VERSION,
      totalQuestions: questions.length,
      submittedAt: new Date().toISOString(),
      answers,
    };

    try {
      const roadmapResponse = await submitCareerDiscoveryQuiz(payload, profile);
      let recommendations = Array.isArray(roadmapResponse?.recommendations)
        ? roadmapResponse.recommendations
        : [];

      try {
        const domainResponse = await getCareerDomainRecommendations(payload, profile);
        if (
          Array.isArray(domainResponse?.recommendations) &&
          domainResponse.recommendations.length > 0
        ) {
          recommendations = domainResponse.recommendations;
        }
      } catch {
        // Keep existing roadmap response if dedicated domain endpoint fails
      }

      const result = {
        ...roadmapResponse,
        recommendations,
      };

      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore storage errors
      }
      if (typeof onSuccess === 'function') {
        onSuccess(result, payload);
      }
      return result;
    } catch (err) {
      const message =
        typeof err?.message === 'string' && err.message.trim()
          ? err.message
          : 'Unable to submit your quiz right now. Your answers are saved—please try again.';
      setSubmitError(message);
      return null;
    } finally {
      setIsSubmitting(false);
    }
  }, [answers, onSuccess, profile, questions, storageKey]);

  const resetDraft = useCallback(() => {
    const fresh = buildInitialAnswers(initialSkills);
    setAnswers(fresh);
    setErrors({});
    setSubmitError('');
    setCurrentIndex(0);
    setMaxUnlockedIndex(0);
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage errors
    }
  }, [initialSkills, storageKey]);

  return {
    questions,
    currentIndex,
    maxUnlockedIndex,
    currentQuestion,
    answers,
    errors,
    isSubmitting,
    submitError,
    setQuestionAnswer,
    handleNext,
    handlePrevious,
    submitQuiz,
    resetDraft,
  };
}