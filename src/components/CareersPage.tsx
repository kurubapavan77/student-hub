import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FolderGit2,
  MessageSquare,
  Search,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { CAREER_PATHS, type CareerOption } from '../data/careers';

interface CareersPageProps {
  selectedCareerId?: string | null;
  onGenerateRoadmapForCareer: (careerTitle: string) => void;
  onAskMentorAboutCareer: (prompt: string) => void;
}

const CATEGORIES = [
  'All',
  'Artificial Intelligence',
  'Software & Web',
  'Data & Analytics',
  'Infrastructure & Security',
  'Design & Product',
] as const;

export function CareersPage({
  selectedCareerId,
  onGenerateRoadmapForCareer,
  onAskMentorAboutCareer,
}: CareersPageProps) {
  const { profile } = useAuth();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [activeId, setActiveId] = useState<string>(selectedCareerId || CAREER_PATHS[0].id);

  const filteredCareers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CAREER_PATHS.filter((c) => {
      const catMatch = category === 'All' || c.category === category;
      const textMatch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.overview.toLowerCase().includes(q) ||
        c.requiredSkills.some((s) => s.toLowerCase().includes(q));
      return catMatch && textMatch;
    });
  }, [search, category]);

  const activeCareer: CareerOption =
    filteredCareers.find((c) => c.id === activeId) ||
    CAREER_PATHS.find((c) => c.id === activeId) ||
    filteredCareers[0] ||
    CAREER_PATHS[0];

  const ownedSkills = new Set((profile?.technicalSkills || []).map((s) => s.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
            Career Exploration
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Compare skills, foundational knowledge, projects, and preparation steps across ten modern technology careers.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search career or skill..."
            className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              category === cat
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Career List */}
        <div className="lg:col-span-4 space-y-2.5">
          {filteredCareers.length === 0 ? (
            <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] text-sm text-slate-500 dark:text-slate-400">
              No career paths match your search filter.
            </div>
          ) : (
            filteredCareers.map((c) => {
              const isSelected = activeCareer.id === c.id;
              const matchCount = c.requiredSkills.filter((s) =>
                ownedSkills.has(s.toLowerCase())
              ).length;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveId(c.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 dark:border-indigo-500'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{c.category}</span>
                    {profile && (
                      <span className="font-mono tabular-nums">
                        {matchCount}/{c.requiredSkills.length} match
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-display font-bold text-slate-900 dark:text-white">
                    {c.title}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Career Detail Panel */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 sm:p-8 space-y-7">
          <div className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
              <Compass className="w-4 h-4" />
              <span>{activeCareer.category}</span>
            </div>
            <h3 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
              {activeCareer.title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {activeCareer.overview}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onGenerateRoadmapForCareer(activeCareer.title)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Build Personalized Roadmap
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onAskMentorAboutCareer(
                    `Explain how I can transition into becoming a ${activeCareer.title} given my current year (${profile?.currentYear || 'college'}) and skills (${profile?.technicalSkills?.join(', ') || 'beginner'}).`
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Ask AI Mentor About This Path
              </button>
            </div>
          </div>

          {/* Required Skills */}
          <div className="space-y-3">
            <h4 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              Required Technical Skills
            </h4>
            <div className="flex flex-wrap gap-2">
              {activeCareer.requiredSkills.map((skill) => {
                const hasIt = ownedSkills.has(skill.toLowerCase());
                return (
                  <span
                    key={skill}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${
                      hasIt
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {hasIt && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {skill}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Required Knowledge */}
          <div className="space-y-2.5">
            <h4 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              Core Knowledge Areas
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {activeCareer.requiredKnowledge.map((k) => (
                <li key={k} className="flex items-start gap-2.5">
                  <span className="text-indigo-500 mt-1 text-xs">●</span>
                  <span>{k}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Learning Roadmap Overview */}
          <div className="space-y-3">
            <h4 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              Standard Learning Roadmap
            </h4>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
              {activeCareer.roadmapStages.map((st) => (
                <div key={st.stage} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{st.stage}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{st.focus}</p>
                  </div>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0">
                    {st.duration}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Suggested Practical Projects */}
          <div className="space-y-3">
            <h4 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              Suggested Practical Projects
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {activeCareer.suggestedProjects.map((proj) => (
                <div
                  key={proj.title}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50 space-y-2"
                >
                  <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                    <FolderGit2 className="w-4 h-4 shrink-0" />
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{proj.title}</p>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {proj.description}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {proj.skillsUsed.join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Career Preparation Steps */}
          <div className="space-y-2.5">
            <h4 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              Career Preparation Steps
            </h4>
            <ol className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside">
              {activeCareer.preparationSteps.map((step) => (
                <li key={step} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
