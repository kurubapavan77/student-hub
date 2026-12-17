import React, { useEffect, useState } from 'react';
import { CheckCircle2, Info, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { CAREER_PATHS } from '../data/careers';
import {
  listAssessments,
  logStudentActivity,
  saveAssessment,
} from '../services/firestoreService';
import type { AssessmentAnswer, SkillAssessment } from '../types';

const ASSESSMENT_QUESTIONS = [
  {
    id: 'q1',
    topic: 'Core Programming & Syntax',
    question: 'How comfortably can you write clean functions, loops, and data models in your primary language?',
  },
  {
    id: 'q2',
    topic: 'Problem Solving & Algorithms',
    question: 'How confident are you breaking down unfamiliar problems into step-by-step logic and analyzing time/space trade-offs?',
  },
  {
    id: 'q3',
    topic: 'Role-Specific Tools & Frameworks',
    question: 'How much hands-on experience do you have with the core frameworks or tools required for your target career?',
  },
  {
    id: 'q4',
    topic: 'Real-World Projects & Debugging',
    question: 'Have you built, debugged, and deployed independent projects beyond classroom assignments?',
  },
  {
    id: 'q5',
    topic: 'Version Control & Collaboration',
    question: 'How comfortable are you using Git branches, pull requests, and reading other people’s code?',
  },
  {
    id: 'q6',
    topic: 'Technical Communication',
    question: 'How clearly can you explain your project architecture, bugs you fixed, and design decisions in an interview?',
  },
];

const RATING_SCALE = [
  { score: 1, label: 'Just starting out' },
  { score: 2, label: 'Basic familiarity' },
  { score: 3, label: 'Can build with guidance' },
  { score: 4, label: 'Independent builder' },
  { score: 5, label: 'Strong / fluent' },
];

export function AssessmentPage() {
  const { user, profile, getIdToken } = useAuth();
  const [targetRole, setTargetRole] = useState(profile?.careerGoal || 'Software Developer');
  const [ratings, setRatings] = useState<Record<string, number>>({
    q1: 3,
    q2: 2,
    q3: 2,
    q4: 2,
    q5: 3,
    q6: 3,
  });
  const [history, setHistory] = useState<SkillAssessment[]>([]);
  const [activeResult, setActiveResult] = useState<SkillAssessment | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const list = await listAssessments(user!.uid);
        if (!cancelled) {
          setHistory(list);
          if (list.length > 0) setActiveResult(list[0]);
        }
      } catch (err) {
        console.error('Failed to load assessments:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !targetRole.trim()) return;
    setError(null);
    setSubmitting(true);

    const answers: AssessmentAnswer[] = ASSESSMENT_QUESTIONS.map((q) => {
      const score = ratings[q.id] ?? 3;
      const label = RATING_SCALE.find((r) => r.score === score)?.label || 'Developing';
      return {
        questionId: q.id,
        topic: q.topic,
        question: q.question,
        score,
        selectedLabel: label,
      };
    });

    try {
      const token = await getIdToken();
      const res = await fetch('/api/ai/assessment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetRole: targetRole.trim(),
          answers,
          profile,
        }),
      });

      const data = (await res.json()) as {
        overallLevel?: SkillAssessment['overallLevel'];
        strengths?: string[];
        skillGaps?: string[];
        recommendedTopics?: string[];
        improvementPlan?: SkillAssessment['improvementPlan'];
        disclaimer?: string;
        error?: string;
      };

      if (!res.ok || !data.overallLevel) {
        throw new Error(data.error || 'Could not analyze assessment.');
      }

      const saved = await saveAssessment(user.uid, {
        targetRole: targetRole.trim(),
        overallLevel: data.overallLevel,
        answers,
        strengths: data.strengths || [],
        skillGaps: data.skillGaps || [],
        recommendedTopics: data.recommendedTopics || [],
        improvementPlan: data.improvementPlan || [],
        disclaimer:
          data.disclaimer ||
          'This self-assessment helps prioritize what to study next and is not a predictive measure or guarantee of hiring outcomes.',
      });

      await logStudentActivity(
        user.uid,
        'assessment',
        `Completed ${saved.targetRole} Skills Check-In`,
        `Current stage: ${saved.overallLevel}`
      );

      setHistory((prev) => [saved, ...prev]);
      setActiveResult(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
          Interactive Skills Assessment
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Reflect on your current skill levels to highlight priority study areas and generate a targeted improvement plan.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Assessment Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-5"
        >
          <div>
            <label htmlFor="asmt-role" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Target Career Role
            </label>
            <input
              id="asmt-role"
              list="asmt-role-list"
              required
              maxLength={120}
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <datalist id="asmt-role-list">
              {CAREER_PATHS.map((c) => (
                <option key={c.id} value={c.title} />
              ))}
            </datalist>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          <div className="space-y-4">
            {ASSESSMENT_QUESTIONS.map((q, idx) => (
              <div
                key={q.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 space-y-3"
              >
                <div className="space-y-1">
                  <p className="text-xs font-mono text-indigo-600 dark:text-indigo-400">
                    0{idx + 1}. {q.topic}
                  </p>
                  <p className="text-sm font-medium text-slate-900 dark:text-white leading-snug">
                    {q.question}
                  </p>
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  {RATING_SCALE.map((opt) => {
                    const selected = ratings[q.id] === opt.score;
                    return (
                      <button
                        key={opt.score}
                        type="button"
                        onClick={() => setRatings((prev) => ({ ...prev, [q.id]: opt.score }))}
                        title={opt.label}
                        className={`min-h-[44px] py-2.5 px-1 rounded-lg border text-xs font-mono font-semibold transition-colors cursor-pointer ${
                          selected
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                        }`}
                      >
                        {opt.score}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Selected: {RATING_SCALE.find((r) => r.score === ratings[q.id])?.label}
                </p>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {submitting ? 'Analyzing Skill Profile...' : 'Generate Skill Improvement Plan'}
          </button>
        </form>

        {/* Results Panel */}
        <div className="lg:col-span-6 space-y-5">
          {history.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {history.slice(0, 5).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveResult(item)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    activeResult?.id === item.id
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {item.targetRole} · {item.overallLevel}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-8 animate-pulse space-y-4">
              <div className="h-6 w-40 bg-slate-100 dark:bg-slate-800 rounded" />
              <div className="h-28 bg-slate-100 dark:bg-slate-800 rounded-xl" />
            </div>
          ) : !activeResult ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-8 text-center space-y-2">
              <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                Complete your first skills check-in
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Rate your comfort across the six core dimensions on the left to receive tailored study recommendations and a structured improvement plan.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 sm:p-7 space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Assessment for {activeResult.targetRole}
                  </p>
                  <h3 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                    Current Standing: {activeResult.overallLevel}
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Current Strengths
                  </h4>
                  <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                    {activeResult.strengths.map((s) => (
                      <li key={s} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    Priority Areas to Strengthen
                  </h4>
                  <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                    {activeResult.skillGaps.map((g) => (
                      <li key={g} className="flex items-start gap-2">
                        <span className="text-amber-500 mt-1 text-xs">●</span>
                        <span>{g}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Recommended Study Topics
                </h4>
                <div className="flex flex-wrap gap-2">
                  {activeResult.recommendedTopics.map((topic) => (
                    <span
                      key={topic}
                      className="px-3 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-display font-bold text-slate-900 dark:text-white">
                  Personalized Skill Improvement Plan
                </h4>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                  {activeResult.improvementPlan.map((step) => (
                    <div key={step.phase} className="p-4 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{step.phase}</p>
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {step.estimatedTime}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{step.action}</p>
                      <p className="text-xs text-indigo-600 dark:text-indigo-400">
                        Practice: {step.practiceProject}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-slate-500" />
                <span>{activeResult.disclaimer}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
