import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Compass,
  ExternalLink,
  Map,
  MessageSquare,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { CAREER_PATHS } from '../data/careers';
import { VERIFIED_INTERNSHIPS } from '../data/internships';
import {
  listAssessments,
  listRoadmaps,
  listStudentActivities,
} from '../services/firestoreService';
import type {
  AppRoute,
  LearningRoadmap,
  SkillAssessment,
  StudentActivity,
} from '../types';

interface DashboardPageProps {
  onNavigate: (route: AppRoute) => void;
  onAskMentorPrompt: (prompt: string) => void;
  onSelectCareer: (careerId: string) => void;
}

export function DashboardPage({
  onNavigate,
  onAskMentorPrompt,
  onSelectCareer,
}: DashboardPageProps) {
  const { user, profile, needsOnboarding } = useAuth();
  const [roadmaps, setRoadmaps] = useState<LearningRoadmap[]>([]);
  const [assessments, setAssessments] = useState<SkillAssessment[]>([]);
  const [activities, setActivities] = useState<StudentActivity[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function load() {
      setLoadingData(true);
      try {
        const [rm, asmt, act] = await Promise.all([
          listRoadmaps(user!.uid),
          listAssessments(user!.uid),
          listStudentActivities(user!.uid),
        ]);
        if (!cancelled) {
          setRoadmaps(rm);
          setAssessments(asmt);
          setActivities(act);
        }
      } catch (err) {
        console.error('Dashboard data load failed:', err);
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const activeRoadmap = roadmaps[0] ?? null;
  const totalTasks = roadmaps.reduce((s, r) => s + r.totalTasksCount, 0);
  const completedTasks = roadmaps.reduce((s, r) => s + r.completedTasksCount, 0);
  const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Compute recommended careers based on profile goal + interests + skills
  const recommendedCareers = useMemo(() => {
    const goalLower = (profile?.careerGoal || '').toLowerCase();
    const interestText = (profile?.interests || []).join(' ').toLowerCase();
    const userSkills = new Set((profile?.technicalSkills || []).map((s) => s.toLowerCase()));

    return [...CAREER_PATHS]
      .map((career) => {
        let score = 0;
        if (goalLower && career.title.toLowerCase().includes(goalLower)) score += 10;
        if (interestText && career.category.toLowerCase().split('&').some((w) => interestText.includes(w.trim()))) {
          score += 4;
        }
        for (const req of career.requiredSkills) {
          if (userSkills.has(req.toLowerCase())) score += 2;
        }
        return { career, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((item) => item.career);
  }, [profile]);

  // Recommended skills missing from student's saved skills for their primary career
  const recommendedSkills = useMemo(() => {
    const primaryCareer =
      CAREER_PATHS.find((c) =>
        profile?.careerGoal ? c.title.toLowerCase() === profile.careerGoal.toLowerCase() : false
      ) || recommendedCareers[0];

    const owned = new Set((profile?.technicalSkills || []).map((s) => s.toLowerCase()));
    return primaryCareer.requiredSkills.filter((s) => !owned.has(s.toLowerCase())).slice(0, 6);
  }, [profile, recommendedCareers]);

  const latestInternships = VERIFIED_INTERNSHIPS.slice(0, 3);
  const firstName = (profile?.fullName || user?.displayName || 'Student').split(' ')[0];

  return (
    <div className="space-y-8">
      {/* Onboarding Banner if profile incomplete */}
      {needsOnboarding && (
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <UserCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Complete your student profile for tailored AI guidance
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Add your college, branch, current skills, and career goal so your AI mentor and roadmaps fit your exact background.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Complete Profile
          </button>
        </div>
      )}

      {/* Welcome Header & AI Mentor Quick Entry */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#1E1B4B] to-[#1E3A8A] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-indigo-200">
            {profile?.collegeName ? `${profile.collegeName} · ` : ''}
            {profile?.branch || 'Undergraduate Explorer'}
            {profile?.currentYear ? ` · ${profile.currentYear}` : ''}
          </p>
          <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-balance">
            Welcome back, {firstName}.
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            {profile?.careerGoal
              ? `Current career target: ${profile.careerGoal}. Ask your AI Career Mentor for project ideas, topic explanations, or internship prep anytime.`
              : 'Set a career goal in your profile or chat with your AI Career Mentor to discover which technology paths match your interests.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('mentor')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white text-slate-900 hover:bg-slate-100 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            Open AI Mentor
          </button>
          <button
            type="button"
            onClick={() => onNavigate('roadmap')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/25 hover:bg-white/10 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Map className="w-4 h-4" />
            {activeRoadmap ? 'View Roadmap' : 'Build Roadmap'}
          </button>
        </div>
      </div>

      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Career Goal</p>
          <p className="text-base font-display font-bold text-slate-900 dark:text-white truncate">
            {profile?.careerGoal || 'Not selected yet'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            {profile?.careerGoal ? 'Update goal' : 'Set career goal'}
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Learning Progress</p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-display font-bold text-slate-900 dark:text-white tabular-nums">
              {progressPct}%
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {completedTasks}/{totalTasks} tasks
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Saved Skills</p>
          <p className="text-2xl font-display font-bold text-slate-900 dark:text-white tabular-nums">
            {profile?.technicalSkills?.length ?? 0}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Level: {profile?.experienceLevel || 'Beginner'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Skills Check-Ins</p>
          <p className="text-2xl font-display font-bold text-slate-900 dark:text-white tabular-nums">
            {assessments.length}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('assessment')}
            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            Take skills assessment
          </button>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Active Roadmap + Recommended Career Paths */}
        <div className="lg:col-span-7 space-y-6">
          {/* Personalized Learning Roadmap Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                  Personalized Learning Roadmap
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeRoadmap ? `${activeRoadmap.targetCareer} · ${activeRoadmap.stages.length} stages` : 'No active roadmap generated yet'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                {activeRoadmap ? 'Open Roadmap' : 'Generate Roadmap'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {loadingData ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800" />
                <div className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800" />
              </div>
            ) : activeRoadmap ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeRoadmap.summary}
                </p>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                  {activeRoadmap.stages.slice(0, 3).map((stage) => {
                    const doneCount = stage.tasks.filter((t) => t.completed).length;
                    return (
                      <div key={stage.id} className="p-3.5 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {stage.stageNumber}. {stage.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {stage.duration} · {stage.focus}
                          </p>
                        </div>
                        <span className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                          {doneCount}/{stage.tasks.length}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-center space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Generate an AI-tailored study roadmap matching your academic year, existing skills, and weekly schedule.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('roadmap')}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Create Personalized Roadmap
                </button>
              </div>
            )}
          </div>

          {/* Recommended Career Paths */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                  Recommended Career Paths
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Matched to your profile interests and current skills
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('careers')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                All 10 Paths
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3">
              {recommendedCareers.map((career) => (
                <button
                  key={career.id}
                  type="button"
                  onClick={() => onSelectCareer(career.id)}
                  className="w-full text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors flex items-start justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Compass className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span>{career.category}</span>
                    </div>
                    <p className="text-sm font-display font-semibold text-slate-900 dark:text-white">
                      {career.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {career.overview}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Recommended Skills, Mentor Starters, Internships, Recent Activity */}
        <div className="lg:col-span-5 space-y-6">
          {/* Quick AI Mentor Prompts */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                Quick AI Mentor Prompts
              </h3>
            </div>
            <div className="space-y-2">
              {[
                'What practical project should I build next based on my current skills?',
                'How should I prepare for technical internships given my current year?',
                'Explain the core skills I am missing for my career goal in simple terms.',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onAskMentorPrompt(q)}
                  className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/30 hover:border-indigo-300 dark:hover:border-indigo-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Recommended Skills */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-3">
            <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
              Recommended Skills to Build Next
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              High-priority skills for {profile?.careerGoal || recommendedCareers[0].title} not yet in your profile:
            </p>
            {recommendedSkills.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {recommendedSkills.map((s) => (
                  <span
                    key={s}
                    className="px-3 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    {s}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-emerald-700 dark:text-emerald-300">
                Your profile already lists the core starter skills for this role. Focus on depth and real projects.
              </p>
            )}
          </div>

          {/* Latest Verified Internship Portals */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                Verified Internship Portals
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('internships')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                View All
              </button>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {latestInternships.map((item) => (
                <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {item.organization} · {item.verificationStatus}
                    </p>
                  </div>
                  <a
                    href={item.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${item.title} official portal`}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 shrink-0"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activities */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
              Recent Activity
            </h3>
            {activities.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your recent roadmaps, assessments, resume edits, and mentor sessions will appear here.
              </p>
            ) : (
              <div className="space-y-3">
                {activities.slice(0, 5).map((act) => (
                  <div key={act.id} className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {act.title}
                      </p>
                      {act.detail && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {act.detail}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Student Ecosystem Quick Links */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-3">
            <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
              Student Hub Ecosystem
            </h3>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-indigo-400 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between cursor-pointer"
              >
                <span>Courses, Hackathons & Scholarships</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-indigo-400 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between cursor-pointer"
              >
                <span>Projects & Saved Bookmarks</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('community')}
                className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-indigo-400 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between cursor-pointer"
              >
                <span>Student Community Discussions</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
