import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  Loader2,
  Map,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { CAREER_PATHS } from '../data/careers';
import {
  createRoadmap,
  deleteRoadmap,
  listRoadmaps,
  logStudentActivity,
  updateRoadmapProgress,
} from '../services/firestoreService';
import type { LearningRoadmap, RoadmapStage } from '../types';

interface RoadmapPageProps {
  initialTargetCareer?: string | null;
  onClearInitialTarget: () => void;
}

export function RoadmapPage({ initialTargetCareer, onClearInitialTarget }: RoadmapPageProps) {
  const { user, profile, getIdToken } = useAuth();
  const [roadmaps, setRoadmaps] = useState<LearningRoadmap[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [targetCareer, setTargetCareer] = useState(
    initialTargetCareer || profile?.careerGoal || 'Software Developer'
  );
  const [weeklyHours, setWeeklyHours] = useState(10);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialTargetCareer) {
      setTargetCareer(initialTargetCareer);
      onClearInitialTarget();
    }
  }, [initialTargetCareer, onClearInitialTarget]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const list = await listRoadmaps(user!.uid);
        if (!cancelled) {
          setRoadmaps(list);
          if (list.length > 0) setActiveId(list[0].id);
        }
      } catch (err) {
        console.error('Failed to load roadmaps:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const activeRoadmap = roadmaps.find((r) => r.id === activeId) || roadmaps[0] || null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !targetCareer.trim()) return;
    setError(null);
    setGenerating(true);

    try {
      const token = await getIdToken();
      const res = await fetch('/api/ai/roadmap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetCareer: targetCareer.trim(),
          branch: profile?.branch || 'Engineering / Computer Science',
          currentYear: profile?.currentYear || '2nd Year',
          existingSkills: profile?.technicalSkills || [],
          interests: profile?.interests || [],
          weeklyHours,
        }),
      });

      const data = (await res.json()) as {
        summary?: string;
        stages?: Array<{
          stageNumber: number;
          title: string;
          duration: string;
          focus: string;
          topics: string[];
          tasks: Array<{ title: string; resource: string; project: string }>;
        }>;
        error?: string;
      };

      if (!res.ok || !data.stages) {
        throw new Error(data.error || 'Could not generate personalized roadmap.');
      }

      const normalizedStages: RoadmapStage[] = data.stages.slice(0, 8).map((st, sIdx) => ({
        id: `st_${sIdx + 1}`,
        stageNumber: st.stageNumber || sIdx + 1,
        title: st.title,
        duration: st.duration,
        focus: st.focus,
        topics: Array.isArray(st.topics) ? st.topics.slice(0, 8) : [],
        tasks: (Array.isArray(st.tasks) ? st.tasks : []).slice(0, 8).map((t, tIdx) => ({
          id: `t_${sIdx + 1}_${tIdx + 1}`,
          title: t.title,
          resource: t.resource,
          project: t.project,
          completed: false,
        })),
      }));

      const totalTasksCount = Math.max(
        1,
        normalizedStages.reduce((sum, st) => sum + st.tasks.length, 0)
      );

      const saved = await createRoadmap(user.uid, {
        targetCareer: targetCareer.trim(),
        branch: profile?.branch || '',
        currentYear: profile?.currentYear || '',
        summary: data.summary || `Personalized ${targetCareer.trim()} roadmap.`,
        stages: normalizedStages,
        completedTasksCount: 0,
        totalTasksCount,
      });

      await logStudentActivity(
        user.uid,
        'roadmap',
        `Generated ${saved.targetCareer} Roadmap`,
        `${saved.stages.length} stages · ${saved.totalTasksCount} milestone tasks`
      );

      setRoadmaps((prev) => [saved, ...prev]);
      setActiveId(saved.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const toggleTask = async (stageId: string, taskId: string) => {
    if (!user || !activeRoadmap) return;
    const updatedStages = activeRoadmap.stages.map((st) => {
      if (st.id !== stageId) return st;
      return {
        ...st,
        tasks: st.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
      };
    });

    const completedTasksCount = updatedStages.reduce(
      (sum, st) => sum + st.tasks.filter((t) => t.completed).length,
      0
    );

    const optimistic: LearningRoadmap = {
      ...activeRoadmap,
      stages: updatedStages,
      completedTasksCount,
    };

    setRoadmaps((prev) => prev.map((r) => (r.id === activeRoadmap.id ? optimistic : r)));

    try {
      await updateRoadmapProgress(user.uid, activeRoadmap.id, updatedStages, completedTasksCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save progress.');
    }
  };

  const handleDelete = async (roadmapId: string) => {
    if (!user) return;
    try {
      await deleteRoadmap(user.uid, roadmapId);
      const remaining = roadmaps.filter((r) => r.id !== roadmapId);
      setRoadmaps(remaining);
      if (activeId === roadmapId) {
        setActiveId(remaining[0]?.id ?? null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete roadmap.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Generator Card */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
              Personalized Learning Roadmap Generator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tailored to your branch ({profile?.branch || 'General'}), year ({profile?.currentYear || 'College'}), and {profile?.technicalSkills?.length || 0} saved skills.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-6">
            <label htmlFor="rm-career" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Target Career Goal
            </label>
            <input
              id="rm-career"
              list="rm-career-list"
              required
              maxLength={120}
              value={targetCareer}
              onChange={(e) => setTargetCareer(e.target.value)}
              placeholder="e.g. AI Engineer or Web Developer"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <datalist id="rm-career-list">
              {CAREER_PATHS.map((c) => (
                <option key={c.id} value={c.title} />
              ))}
            </datalist>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="rm-hours" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Weekly Study Hours
            </label>
            <input
              id="rm-hours"
              type="number"
              min={3}
              max={40}
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(Number(e.target.value) || 10)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={generating}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {generating ? 'Generating...' : 'Generate Roadmap'}
            </button>
          </div>
        </div>
      </form>

      {/* Roadmaps Switcher + Active Stages */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-8 space-y-4 animate-pulse">
          <div className="h-6 w-48 bg-slate-100 dark:bg-slate-800 rounded" />
          <div className="h-24 bg-slate-100 dark:bg-slate-800 rounded-xl" />
        </div>
      ) : !activeRoadmap ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-12 text-center space-y-3">
          <Map className="w-8 h-8 text-indigo-500 mx-auto" />
          <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
            No learning roadmaps created yet
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Choose a target career above and click Generate Roadmap to build your interactive stage-by-stage checklist.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Saved Roadmap Tabs */}
          {roadmaps.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {roadmaps.map((rm) => (
                <button
                  key={rm.id}
                  type="button"
                  onClick={() => setActiveId(rm.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    activeRoadmap.id === rm.id
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white dark:bg-[#0F172A] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                  }`}
                >
                  {rm.targetCareer} ({rm.completedTasksCount}/{rm.totalTasksCount})
                </button>
              ))}
            </div>
          )}

          {/* Active Roadmap Overview */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                  {activeRoadmap.targetCareer} Roadmap
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                  {activeRoadmap.summary}
                </p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <p className="text-xl font-display font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {Math.round((activeRoadmap.completedTasksCount / activeRoadmap.totalTasksCount) * 100)}%
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {activeRoadmap.completedTasksCount} of {activeRoadmap.totalTasksCount} completed
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(activeRoadmap.id)}
                  aria-label="Delete roadmap"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-rose-600 hover:border-rose-300 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all duration-300"
                style={{
                  width: `${Math.round(
                    (activeRoadmap.completedTasksCount / activeRoadmap.totalTasksCount) * 100
                  )}%`,
                }}
              />
            </div>
          </div>

          {/* Stages */}
          <div className="space-y-4">
            {activeRoadmap.stages.map((stage) => {
              const stageDone = stage.tasks.filter((t) => t.completed).length;
              return (
                <div
                  key={stage.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-mono text-indigo-600 dark:text-indigo-400">
                        Stage {stage.stageNumber} · {stage.duration}
                      </p>
                      <h4 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                        {stage.title}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        {stage.focus}
                      </p>
                    </div>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {stageDone}/{stage.tasks.length} tasks done
                    </span>
                  </div>

                  {stage.topics.length > 0 && (
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">Topics: </span>
                      {stage.topics.join(' · ')}
                    </div>
                  )}

                  <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                    {stage.tasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => toggleTask(stage.id, task.id)}
                        className="w-full text-left p-4 flex items-start gap-3.5 hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors cursor-pointer"
                      >
                        {task.completed ? (
                          <CheckSquare className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="space-y-1 min-w-0">
                          <p
                            className={`text-sm font-medium ${
                              task.completed
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-semibold">Resource:</span> {task.resource}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-semibold">Practice project:</span> {task.project}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
