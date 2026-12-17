import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  FileText,
  GraduationCap,
  Layers,
  Moon,
  Sun,
  Target,
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import type { AppRoute } from '../types';

interface LandingPageProps {
  isAuthenticated: boolean;
  onNavigate: (route: AppRoute) => void;
}

export function LandingPage({ isAuthenticated, onNavigate }: LandingPageProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#070B19] text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: [Brand title, one line] — [4 concise nav links] — [1 primary action] */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#070B19]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            Student Hub
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#capabilities"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <button
              type="button"
              onClick={() => onNavigate('careers')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Career Paths
            </button>
            <button
              type="button"
              onClick={() => onNavigate('internships')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Internships
            </button>
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'login')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? 'Dashboard' : 'Sign In'}
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'signup')}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? 'Open Workspace' : 'Get Started'}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split Section */}
        <section className="max-w-6xl mx-auto px-6 pt-12 pb-16 lg:pt-20 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-2 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                <span>AI Career Guidance for College Students</span>
                <span aria-hidden="true">·</span>
                <span>Personalized Roadmaps</span>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-slate-900 dark:text-white text-balance leading-[1.12]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                Chart your engineering and tech career with clarity.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Student Hub pairs an adaptive AI Career Mentor with structured learning roadmaps, honest skills check-ins, verified internship portals, and an authentic resume builder tailored to your degree and goals.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'signup')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isAuthenticated ? 'Go to Student Dashboard' : 'Start Free Student Account'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="px-5 py-3 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-sm font-semibold text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Sign In
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900">
                <img
                  src="/src/assets/images/hero_student_workspace_1796784852134.jpg"
                  alt="College student planning a technical career roadmap on a laptop in a quiet university library"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#070B19]/85 via-[#070B19]/20 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 text-white space-y-1">
                  <p className="text-xs font-medium text-indigo-200">
                    Built for 1st Year through Graduate Cohorts
                  </p>
                  <p className="text-sm sm:text-base font-display font-semibold">
                    From foundational coursework to real open-source and industry internships.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Full-Width Key Facts Strip */}
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0F172A] divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
            <div className="p-5 space-y-1">
              <p className="text-2xl font-display font-bold text-slate-900 dark:text-white tabular-nums">10+</p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Structured tech career guides with project blueprints
              </p>
            </div>
            <div className="p-5 space-y-1">
              <p className="text-2xl font-display font-bold text-slate-900 dark:text-white">Context-Aware</p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                AI mentor grounded in your branch, year, and saved skills
              </p>
            </div>
            <div className="p-5 space-y-1">
              <p className="text-2xl font-display font-bold text-slate-900 dark:text-white">4-Stage</p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Interactive learning roadmaps with live task tracking
              </p>
            </div>
            <div className="p-5 space-y-1">
              <p className="text-2xl font-display font-bold text-slate-900 dark:text-white">Verified Only</p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Official internship portals with honest cycle status labels
              </p>
            </div>
          </div>
        </section>

        {/* Core Capabilities Asymmetric Bento */}
        <section id="capabilities" className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B1120] py-16 lg:py-24">
          <div className="max-w-6xl mx-auto px-6 space-y-12">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold tracking-wide text-indigo-600 dark:text-indigo-400">
                Core Workspace
              </p>
              <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                Everything a student needs to turn coursework into industry readiness.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0F172A] p-7 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>01. Personal AI Career Mentor</span>
                    <span aria-hidden="true">·</span>
                    <span>Conversational Memory</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-white">
                    Ask tough career questions in plain English and get clear, realistic steps.
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                    Your mentor reads your saved college branch, academic year, technical skills, and career goals to recommend practical projects, clarify complex topics, and guide interview prep without hype or false promises.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-400">
                  <span>Project Ideation</span>
                  <span aria-hidden="true">·</span>
                  <span>Concept Breakdown</span>
                  <span aria-hidden="true">·</span>
                  <span>Interview Preparation</span>
                  <span aria-hidden="true">·</span>
                  <span>Resume Feedback</span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0F172A] p-7 flex flex-col justify-between gap-5">
                <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/70 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <Target className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">02. Roadmaps</p>
                  <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                    Adaptive Learning Roadmaps
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Generate stage-by-stage study plans based on your weekly hours and mark off milestones as you learn.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0F172A] p-7 flex flex-col justify-between gap-5">
                <div className="w-10 h-10 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800/70 flex items-center justify-center text-sky-600 dark:text-sky-400">
                  <Layers className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">03. Assessment</p>
                  <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                    Honest Skills Check-Ins
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Identify your current strengths, pinpoint missing fundamentals, and build a focused study plan.
                  </p>
                </div>
              </div>

              <div className="md:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0F172A] p-7 sm:p-8 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                <div className="sm:col-span-7 space-y-3">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>04. Resume Builder & Verified Portals</span>
                  </div>
                  <h3 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                    Authentic resumes and official internship guidance.
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Polish your real projects and internships with clear action verbs—without ever fabricating achievements—and prepare for verified programs like Google Summer of Code, MLH Fellowship, LFX, and university SWE tracks.
                  </p>
                </div>
                <div className="sm:col-span-5 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700/60">
                  <img
                    src="/src/assets/images/career_campus_collab_1796784851992.jpg"
                    alt="Engineering students collaborating on campus projects"
                    referrerPolicy="no-referrer"
                    className="w-full h-44 object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Career Pathways Preview */}
        <section id="pathways" className="py-16 lg:py-24 max-w-6xl mx-auto px-6 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-indigo-600 dark:text-indigo-400">
                Career Exploration
              </p>
              <h2 className="text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                Explore ten dedicated technology career tracks.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('careers')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore all career blueprints
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: Compass, title: 'AI & Machine Learning Engineer', detail: 'Applied LLMs, PyTorch, RAG pipelines, and model evaluation' },
              { icon: BookOpen, title: 'Software & Web Developer', detail: 'Data structures, TypeScript, React, backend APIs, and databases' },
              { icon: GraduationCap, title: 'Data Analyst & Scientist', detail: 'SQL window functions, statistics, experimentation, and BI storytelling' },
              { icon: FileText, title: 'Cybersecurity & Cloud Engineer', detail: 'Linux internals, OWASP security, Docker, Terraform, and IAM' },
              { icon: Layers, title: 'UI/UX Product Designer', detail: 'User research, information architecture, Figma systems, and WCAG' },
              { icon: Target, title: 'DevOps & Site Reliability', detail: 'CI/CD automation, observability metrics, and reliable deployments' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-3"
                >
                  <Icon className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-base font-display font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Mentorship CTA Band */}
        <section id="mentorship" className="max-w-6xl mx-auto px-6 pb-20">
          <div className="rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#1E1B4B] to-[#1E3A8A] p-8 sm:p-12 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-balance">
                Ready to map out your next semester and internship strategy?
              </h2>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                Sign in with Google or email to save your student profile, generate your first personalized learning roadmap, and talk directly with your AI Career Mentor.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? 'mentor' : 'signup')}
              className="px-6 py-3 rounded-lg bg-white text-slate-900 hover:bg-slate-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? 'Open AI Career Mentor' : 'Create Student Account'}
            </button>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="font-display font-semibold text-slate-800 dark:text-slate-200">Student Hub</span>
            <span aria-hidden="true">·</span>
            <span>Career Guidance & Mentorship Platform for College Students</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onNavigate('signup')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Sign Up
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
