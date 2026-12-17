/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AppShell } from './components/AppShell';
import { AuthPages, EmailVerificationGate } from './components/AuthPages';
import { AssessmentPage } from './components/AssessmentPage';
import { CareersPage } from './components/CareersPage';
import { CommunityPage } from './components/CommunityPage';
import { DashboardPage } from './components/DashboardPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExploreOpportunitiesPage } from './components/ExploreOpportunitiesPage';
import { InternshipsPage } from './components/InternshipsPage';
import { LandingPage } from './components/LandingPage';
import { MentorPage } from './components/MentorPage';
import { ProfilePage } from './components/ProfilePage';
import { ProjectsBookmarksPage } from './components/ProjectsBookmarksPage';
import { ResumeBuilderPage } from './components/ResumeBuilderPage';
import { RoadmapPage } from './components/RoadmapPage';
import { SettingsPage } from './components/SettingsPage';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import type { AppRoute } from './types';

function StudentHubRouter() {
  const { authReady, user } = useAuth();
  const [route, setRoute] = useState<AppRoute>('landing');
  const [mentorInitialPrompt, setMentorInitialPrompt] = useState<string | null>(null);
  const [selectedCareerId, setSelectedCareerId] = useState<string | null>(null);
  const [roadmapTargetCareer, setRoadmapTargetCareer] = useState<string | null>(null);

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] dark:bg-[#070B19] gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-600 dark:text-indigo-400" />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          Loading Student Hub...
        </p>
      </div>
    );
  }

  const isAuthPage = route === 'login' || route === 'signup' || route === 'forgot-password';
  const isPublicBrowsePage = route === 'careers' || route === 'internships' || route === 'explore';
  const isPublicPage = route === 'landing' || isAuthPage || isPublicBrowsePage;

  // If authenticated user visits login/signup, guide them straight into the workspace
  if (user && isAuthPage) {
    if (!user.emailVerified) {
      return <EmailVerificationGate />;
    }
    return (
      <AppShell activeRoute="dashboard" onNavigate={setRoute}>
        <DashboardPage
          onNavigate={setRoute}
          onAskMentorPrompt={(prompt) => {
            setMentorInitialPrompt(prompt);
            setRoute('mentor');
          }}
          onSelectCareer={(cid) => {
            setSelectedCareerId(cid);
            setRoute('careers');
          }}
        />
      </AppShell>
    );
  }

  // Landing Page
  if (route === 'landing') {
    return <LandingPage isAuthenticated={Boolean(user)} onNavigate={setRoute} />;
  }

  // Auth Pages
  if (route === 'login' || route === 'signup' || route === 'forgot-password') {
    return <AuthPages mode={route} onNavigate={setRoute} />;
  }

  // Public Browse Pages (Careers, Internships, Courses/Hackathons/Scholarships accessible without login)
  if (!user && isPublicBrowsePage) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#070B19] text-slate-900 dark:text-slate-100 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#070B19]/90 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => setRoute('landing')}
              className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Student Hub
            </button>

            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
              <button
                type="button"
                onClick={() => setRoute('landing')}
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => setRoute('careers')}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'careers'
                    ? 'text-indigo-600 dark:text-indigo-400 font-semibold'
                    : 'hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Career Paths
              </button>
              <button
                type="button"
                onClick={() => setRoute('internships')}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'internships'
                    ? 'text-indigo-600 dark:text-indigo-400 font-semibold'
                    : 'hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Internships
              </button>
              <button
                type="button"
                onClick={() => setRoute('explore')}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'explore'
                    ? 'text-indigo-600 dark:text-indigo-400 font-semibold'
                    : 'hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Courses & Hackathons
              </button>
              <button
                type="button"
                onClick={() => setRoute('login')}
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            </nav>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() => setRoute('signup')}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Get Started
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
          {route === 'careers' && (
            <CareersPage
              selectedCareerId={selectedCareerId}
              onGenerateRoadmapForCareer={() => setRoute('signup')}
              onAskMentorAboutCareer={() => setRoute('signup')}
            />
          )}
          {route === 'internships' && (
            <InternshipsPage onRequireAuth={() => setRoute('login')} />
          )}
          {route === 'explore' && (
            <ExploreOpportunitiesPage onRequireAuth={() => setRoute('login')} />
          )}
        </main>
      </div>
    );
  }

  // Protected Dashboard Routes
  if (!user && !isPublicPage) {
    return <AuthPages mode="login" onNavigate={setRoute} />;
  }

  if (user && !user.emailVerified) {
    return <EmailVerificationGate />;
  }

  return (
    <AppShell activeRoute={route} onNavigate={setRoute}>
      <AnimatePresence mode="wait">
        <motion.div
          key={route}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {route === 'dashboard' && (
            <DashboardPage
              onNavigate={setRoute}
              onAskMentorPrompt={(prompt) => {
                setMentorInitialPrompt(prompt);
                setRoute('mentor');
              }}
              onSelectCareer={(cid) => {
                setSelectedCareerId(cid);
                setRoute('careers');
              }}
            />
          )}
          {route === 'profile' && <ProfilePage onNavigate={setRoute} />}
          {route === 'mentor' && (
            <MentorPage
              initialPrompt={mentorInitialPrompt}
              onClearInitialPrompt={() => setMentorInitialPrompt(null)}
            />
          )}
          {route === 'careers' && (
            <CareersPage
              selectedCareerId={selectedCareerId}
              onGenerateRoadmapForCareer={(title) => {
                setRoadmapTargetCareer(title);
                setRoute('roadmap');
              }}
              onAskMentorAboutCareer={(prompt) => {
                setMentorInitialPrompt(prompt);
                setRoute('mentor');
              }}
            />
          )}
          {route === 'roadmap' && (
            <RoadmapPage
              initialTargetCareer={roadmapTargetCareer}
              onClearInitialTarget={() => setRoadmapTargetCareer(null)}
            />
          )}
          {route === 'assessment' && <AssessmentPage />}
          {route === 'internships' && <InternshipsPage />}
          {route === 'explore' && <ExploreOpportunitiesPage />}
          {route === 'projects' && <ProjectsBookmarksPage />}
          {route === 'community' && <CommunityPage />}
          {route === 'resume' && <ResumeBuilderPage />}
          {route === 'settings' && <SettingsPage />}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <StudentHubRouter />
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
