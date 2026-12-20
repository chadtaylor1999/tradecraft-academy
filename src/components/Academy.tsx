import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  Compass,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { ACADEMY_MODULES, QUIZ_QUESTIONS } from '../data/curriculum';
import type { AcademyProgress, TabId } from '../types/trading';
import { PatternDiagram } from './PatternDiagrams';

interface AcademyProps {
  progress: AcademyProgress;
  onUpdateProgress: (updater: (prev: AcademyProgress) => AcademyProgress) => void;
  onOpenDrill: (tab: TabId, scenarioId?: string) => void;
}

export const Academy: React.FC<AcademyProps> = ({
  progress,
  onUpdateProgress,
  onOpenDrill,
}) => {
  const [view, setView] = useState<'modules' | 'quiz'>('modules');
  const [expandedId, setExpandedId] = useState<string>(ACADEMY_MODULES[0].id);
  const [answers, setAnswers] = useState<Record<string, number>>(progress.lastQuizAnswers ?? {});
  const [submitted, setSubmitted] = useState(false);

  const completedCount = progress.completedModules.length;
  const modulePct = (completedCount / ACADEMY_MODULES.length) * 100;
  const bestQuizPct =
    progress.totalQuizQuestions > 0
      ? (progress.bestQuizScore / progress.totalQuizQuestions) * 100
      : 0;

  const answeredCount = Object.keys(answers).length;
  const currentCorrect = QUIZ_QUESTIONS.reduce(
    (sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0),
    0,
  );

  function toggleComplete(id: string) {
    onUpdateProgress((prev) => {
      const exists = prev.completedModules.includes(id);
      const next = exists
        ? prev.completedModules.filter((m) => m !== id)
        : [...prev.completedModules, id];
      return { ...prev, completedModules: next };
    });
  }

  function handleSelectAnswer(qId: string, idx: number) {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [qId]: idx }));
  }

  function handleSubmitQuiz() {
    setSubmitted(true);
    const score = QUIZ_QUESTIONS.reduce(
      (sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0),
      0,
    );
    onUpdateProgress((prev) => ({
      ...prev,
      bestQuizScore: Math.max(prev.bestQuizScore, score),
      totalQuizQuestions: QUIZ_QUESTIONS.length,
      quizAttempts: prev.quizAttempts + 1,
      lastQuizAnswers: answers,
    }));
  }

  function handleRetryQuiz() {
    setAnswers({});
    setSubmitted(false);
  }

  return (
    <div>
      {/* Friendly 4-step welcome roadmap */}
      <div className="welcome-hero">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Compass size={22} className="text-sky" />
            <div>
              <h1 style={{ margin: 0, fontSize: 21, fontWeight: 800, color: '#f8fafc' }}>
                Welcome to TradeCraft — Start Here!
              </h1>
              <p style={{ margin: 0, fontSize: 13, color: '#cbd5e1' }}>
                Zero real money is used in this app. Confused by any trading word? Click <strong>&ldquo;Dictionary (A–Z)&rdquo;</strong> in the top bar anytime!
              </p>
            </div>
          </div>
          <span className="badge badge-bull">100% FAKE PRACTICE MONEY</span>
        </div>

        <div className="roadmap-grid">
          <div className="roadmap-step" onClick={() => setView('modules')}>
            <span className="step-num">STEP 1</span>
            <strong>Read 6 Short Lessons</strong>
            <span className="muted-xs">Plain English, zero mystery words ({completedCount}/6 done).</span>
          </div>
          <div className="roadmap-step" onClick={() => onOpenDrill('cheatsheet')}>
            <span className="step-num">STEP 2</span>
            <strong>Check Picture Cheat Sheet</strong>
            <span className="muted-xs">Easy drawings showing every chart clue.</span>
          </div>
          <div className="roadmap-step" onClick={() => onOpenDrill('tradelab', 'ict-ny-bullish-sb')}>
            <span className="step-num">STEP 3</span>
            <strong>Practice With $10,000 Fake</strong>
            <span className="muted-xs">Click &ldquo;+1 Bar&rdquo; slowly to test ideas risk-free.</span>
          </div>
          <div className="roadmap-step" onClick={() => onOpenDrill('journal')}>
            <span className="step-num">STEP 4</span>
            <strong>Pass 5 Real-Money Goals</strong>
            <span className="muted-xs">50+ practice trades &amp; 80% quiz score first.</span>
          </div>
        </div>
      </div>

      <div className="page-header">
        <div>
          <h2 style={{ margin: '0 0 2px', fontSize: 18, color: '#f8fafc' }}>
            {view === 'modules' ? '6 Simple Lessons' : '18-Question Practice Quiz'}
          </h2>
          <p>
            Go at your own pace. Tap a lesson to open it, mark it done, then try its practice chart!
          </p>
        </div>
        <div className="seg-group">
          <button
            type="button"
            className={`seg-btn ${view === 'modules' ? 'active' : ''}`}
            onClick={() => setView('modules')}
          >
            6 Lessons ({completedCount}/{ACADEMY_MODULES.length})
          </button>
          <button
            type="button"
            className={`seg-btn ${view === 'quiz' ? 'active' : ''}`}
            onClick={() => setView('quiz')}
          >
            Take the Quiz (Best: {bestQuizPct.toFixed(0)}%)
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
          <div>
            <strong style={{ fontSize: 13 }}>Lessons Finished:</strong>{' '}
            <span className="mono text-bull">{completedCount} of {ACADEMY_MODULES.length}</span>
          </div>
          <div>
            <strong style={{ fontSize: 13 }}>Best Quiz Score (Goal: 80% / 15 correct):</strong>{' '}
            <span className={`mono ${bestQuizPct >= 80 ? 'text-bull' : 'text-gold'}`}>
              {progress.bestQuizScore} / {QUIZ_QUESTIONS.length} ({bestQuizPct.toFixed(0)}%)
            </span>
          </div>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${Math.round((modulePct + bestQuizPct) / 2)}%` }} />
        </div>
      </div>

      {view === 'modules' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {ACADEMY_MODULES.map((mod) => {
            const done = progress.completedModules.includes(mod.id);
            const open = expandedId === mod.id;
            return (
              <div key={mod.id} className={`card module-card ${done ? 'completed' : ''}`}>
                <div
                  style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, cursor: 'pointer' }}
                  onClick={() => setExpandedId(open ? '' : mod.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className={`badge ${done ? 'badge-bull' : 'badge-sky'}`}>
                      Lesson {mod.number}
                    </span>
                    <strong style={{ fontSize: 15, color: '#f8fafc' }}>{mod.title}</strong>
                  </div>
                  <div className="toolbar-group">
                    <span className="badge badge-muted">{mod.difficulty}</span>
                    <span className="muted-xs">{mod.duration}</span>
                    <button
                      type="button"
                      className={`btn btn-xs ${done ? 'btn-bull' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleComplete(mod.id);
                      }}
                    >
                      {done ? <CheckCircle2 size={13} /> : <Circle size={13} />}
                      {done ? 'Done!' : 'Mark Done'}
                    </button>
                  </div>
                </div>

                {open && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 6, borderTop: '1px solid var(--border)' }}>
                    <p style={{ margin: 0, color: '#cbd5e1', fontSize: 13.5 }}>{mod.summary}</p>
                    {mod.diagram && (
                      <div style={{ maxWidth: 460 }}>
                        <PatternDiagram id={mod.diagram} height={175} />
                      </div>
                    )}
                    <ul className="cs-rules" style={{ fontSize: 13.5, gap: 6 }}>
                      {mod.keyPoints.map((pt) => (
                        <li key={pt}>{pt}</li>
                      ))}
                    </ul>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-xs"
                        onClick={() => onOpenDrill(mod.drillAction.tab, mod.drillAction.scenarioId)}
                      >
                        {mod.drillAction.label}
                        <ArrowRight size={13} />
                      </button>
                      {!done && (
                        <button type="button" className="btn btn-xs" onClick={() => toggleComplete(mod.id)}>
                          <CheckCircle2 size={13} /> Mark This Lesson Done
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {submitted && (
            <div className={`card ${currentCorrect / QUIZ_QUESTIONS.length >= 0.8 ? 'alert-ok' : 'alert-warn'}`} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Award size={26} />
                <div>
                  <strong style={{ fontSize: 16 }}>
                    You got {currentCorrect} out of {QUIZ_QUESTIONS.length} ({((currentCorrect / QUIZ_QUESTIONS.length) * 100).toFixed(0)}%)
                  </strong>
                  <div style={{ fontSize: 12.5 }}>
                    {currentCorrect / QUIZ_QUESTIONS.length >= 0.8
                      ? 'AWESOME JOB! You passed the quiz goal (80%+).'
                      : 'Good try! Read the short explanations below and try again to hit 15 out of 18 (80%).'}
                  </div>
                </div>
              </div>
              <button type="button" className="btn" onClick={handleRetryQuiz}>
                <RotateCcw size={14} /> Try Quiz Again
              </button>
            </div>
          )}

          {QUIZ_QUESTIONS.map((q, qi) => {
            const picked = answers[q.id];
            const isCorrect = picked === q.correctIndex;
            return (
              <div key={q.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className="badge badge-sky">
                    Question {qi + 1} · {q.module}
                  </span>
                  {submitted && (
                    <span className={`badge ${isCorrect ? 'badge-bull' : 'badge-bear'}`}>
                      {isCorrect ? 'Got It!' : 'Check Answer'}
                    </span>
                  )}
                </div>
                <strong style={{ fontSize: 14.5, color: '#f8fafc' }}>{q.question}</strong>
                {q.diagram && (
                  <div style={{ maxWidth: 420 }}>
                    <PatternDiagram id={q.diagram} height={155} />
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {q.options.map((opt, oi) => {
                    const cls = submitted
                      ? oi === q.correctIndex
                        ? 'quiz-option correct'
                        : oi === picked
                          ? 'quiz-option wrong'
                          : 'quiz-option'
                      : 'quiz-option';
                    return (
                      <button
                        key={opt}
                        type="button"
                        className={cls}
                        style={
                          !submitted && picked === oi
                            ? { borderColor: 'var(--sky)', background: 'var(--sky-soft)' }
                            : undefined
                        }
                        disabled={submitted}
                        onClick={() => handleSelectAnswer(q.id, oi)}
                      >
                        <span className="mono strong" style={{ minWidth: 18 }}>
                          {String.fromCharCode(65 + oi)}.
                        </span>
                        <span style={{ flex: 1 }}>{opt}</span>
                        {submitted && oi === q.correctIndex && <CheckCircle2 size={15} className="text-bull" />}
                        {submitted && oi === picked && oi !== q.correctIndex && <XCircle size={15} className="text-bear" />}
                      </button>
                    );
                  })}
                </div>
                {submitted && (
                  <div className={`cs-callout ${isCorrect ? 'alert-ok' : 'alert-warn'}`}>
                    <strong>Why:</strong> {q.explanation}
                  </div>
                )}
              </div>
            );
          })}

          {!submitted && (
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <span className="muted-xs">
                Answered {answeredCount} of {QUIZ_QUESTIONS.length} questions
              </span>
              <button
                type="button"
                className="btn btn-primary"
                disabled={answeredCount < QUIZ_QUESTIONS.length}
                onClick={handleSubmitQuiz}
              >
                Check My Answers ({answeredCount}/{QUIZ_QUESTIONS.length})
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
