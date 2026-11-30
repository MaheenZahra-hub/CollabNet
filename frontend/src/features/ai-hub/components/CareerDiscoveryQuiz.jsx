import { CAREER_QUIZ_SECTIONS } from '../data/careerQuizQuestions';
import { useCareerQuiz } from '../hooks/useCareerQuiz';
import CareerQuizQuestionCard from './CareerQuizQuestionCard';

export default function CareerDiscoveryQuiz({
  userId,
  initialSkills = [],
  profile = null,
  onSuccess,
}) {
  const {
    questions,
    currentIndex,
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
  } = useCareerQuiz({ userId, initialSkills, profile, onSuccess });

  const totalQuestions = questions.length;
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const progressPercent = Math.round(((currentIndex + 1) / totalQuestions) * 100);

  const activeSection = CAREER_QUIZ_SECTIONS.find(
    (sec) => sec.id === currentQuestion?.section
  );

  return (
    <section className="sd-card" style={{ padding: '24px' }} aria-label="Career Discovery Quiz">
      <div
        style={{
          paddingBottom: '14px',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <span
          style={{
            fontSize: '11px',
            fontWeight: 700,
            color: 'var(--blue)',
            letterSpacing: '0.04em',
          }}
        >
          {activeSection?.label || 'CAREER DISCOVERY QUIZ'}
        </span>
        <h1 style={{ margin: '4px 0 0 0', fontSize: '20px', fontWeight: 800, color: 'var(--black)' }}>
          Discover My Career
        </h1>
      </div>

      {/* Progress Bar Only */}
      <div style={{ marginTop: '14px' }}>
        <div
          style={{
            width: '100%',
            height: '8px',
            borderRadius: '999px',
            backgroundColor: 'var(--blue-light)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${progressPercent}%`,
              height: '100%',
              borderRadius: '999px',
              backgroundColor: 'var(--blue)',
              transition: 'width 0.25s ease',
            }}
          />
        </div>
      </div>

      {/* Submission Error Banner */}
      {submitError && (
        <div
          role="alert"
          style={{
            marginTop: '16px',
            padding: '12px 16px',
            borderRadius: '12px',
            backgroundColor: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#991B1B',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            fontSize: '13px',
          }}
        >
          <span>{String(submitError)}</span>
          {isLastQuestion && (
            <button
              type="button"
              onClick={submitQuiz}
              disabled={isSubmitting}
              className="btn btn-primary"
              style={{ padding: '6px 14px', fontSize: '12px' }}
            >
              {isSubmitting ? 'Retrying...' : 'Retry Submission'}
            </button>
          )}
        </div>
      )}

      {/* Active Question */}
      <div
        style={{
          marginTop: '20px',
          padding: '20px',
          borderRadius: '14px',
          backgroundColor: 'var(--off-white)',
          border: '1px solid var(--border)',
        }}
      >
        <CareerQuizQuestionCard
          question={currentQuestion}
          value={answers[currentQuestion.id]}
          error={errors[currentQuestion.id]}
          onChange={setQuestionAnswer}
        />
      </div>

      {/* Footer Navigation */}
      <div
        style={{
          marginTop: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={handlePrevious}
            disabled={currentIndex === 0 || isSubmitting}
            className="btn btn-outline"
            style={{ opacity: currentIndex === 0 ? 0.5 : 1 }}
          >
            Previous
          </button>
          <button
            type="button"
            onClick={resetDraft}
            disabled={isSubmitting}
            className="btn btn-outline"
            style={{ fontSize: '12px' }}
          >
            Clear Draft
          </button>
        </div>

        {!isLastQuestion ? (
          <button
            type="button"
            onClick={handleNext}
            disabled={isSubmitting}
            className="btn btn-primary"
          >
            Next Question →
          </button>
        ) : (
          <button
            type="button"
            onClick={submitQuiz}
            disabled={isSubmitting}
            className="btn btn-primary"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Discovery Quiz'}
          </button>
        )}
      </div>
    </section>
  );
}