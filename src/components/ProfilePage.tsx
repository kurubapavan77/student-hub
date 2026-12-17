import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Plus, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { CAREER_PATHS } from '../data/careers';
import type { AcademicYear, AppRoute, ExperienceLevel } from '../types';

const SUGGESTED_SKILLS = [
  'Python', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'SQL',
  'Java', 'C++', 'Git', 'Tailwind CSS', 'Docker', 'PyTorch', 'Figma', 'Linux',
];

const SUGGESTED_INTERESTS = [
  'Artificial Intelligence', 'Web Development', 'Backend Systems',
  'Data Science', 'Cloud Infrastructure', 'Cybersecurity', 'UI/UX Design', 'Open Source',
];

export function ProfilePage({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { user, profile, saveProfile } = useAuth();

  const [fullName, setFullName] = useState(profile?.fullName || user?.displayName || '');
  const [collegeName, setCollegeName] = useState(profile?.collegeName || '');
  const [branch, setBranch] = useState(profile?.branch || '');
  const [currentYear, setCurrentYear] = useState<AcademicYear>(profile?.currentYear || '2nd Year');
  const [careerGoal, setCareerGoal] = useState(profile?.careerGoal || '');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(profile?.experienceLevel || 'Beginner');
  const [technicalSkills, setTechnicalSkills] = useState<string[]>(profile?.technicalSkills || []);
  const [interests, setInterests] = useState<string[]>(profile?.interests || []);
  const [skillInput, setSkillInput] = useState('');
  const [interestInput, setInterestInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || user?.displayName || '');
      setCollegeName(profile.collegeName || '');
      setBranch(profile.branch || '');
      setCurrentYear(profile.currentYear || '2nd Year');
      setCareerGoal(profile.careerGoal || '');
      setExperienceLevel(profile.experienceLevel || 'Beginner');
      setTechnicalSkills(profile.technicalSkills || []);
      setInterests(profile.interests || []);
    }
  }, [profile, user]);

  const addSkill = (val: string) => {
    const clean = val.trim();
    if (!clean) return;
    if (technicalSkills.length >= 25) return;
    if (!technicalSkills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setTechnicalSkills((prev) => [...prev, clean.slice(0, 60)]);
    }
    setSkillInput('');
  };

  const addInterest = (val: string) => {
    const clean = val.trim();
    if (!clean) return;
    if (interests.length >= 15) return;
    if (!interests.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setInterests((prev) => [...prev, clean.slice(0, 60)]);
    }
    setInterestInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedBanner(null);

    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }

    setSaving(true);
    try {
      await saveProfile({
        fullName: fullName.trim(),
        email: user?.email || profile?.email || '',
        collegeName: collegeName.trim(),
        branch: branch.trim(),
        currentYear,
        careerGoal: careerGoal.trim(),
        experienceLevel,
        technicalSkills,
        interests,
      });
      setSavedBanner('Student profile saved. Your AI Career Mentor and roadmaps will use these preferences.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
          {profile ? 'Student Profile & Preferences' : 'Complete Your Student Profile'}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Your academic branch, year, skills, and career goals personalize every AI mentor response and learning roadmap.
        </p>
      </div>

      {savedBanner && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View Dashboard
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="prof-email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              id="prof-email"
              type="email"
              disabled
              value={user?.email || profile?.email || ''}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-sm cursor-not-allowed"
            />
          </div>

          <div>
            <label htmlFor="prof-college" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              College / University Name
            </label>
            <input
              id="prof-college"
              type="text"
              maxLength={150}
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
              placeholder="e.g. National Institute of Technology"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="prof-branch" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Branch / Major
            </label>
            <input
              id="prof-branch"
              type="text"
              maxLength={100}
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="e.g. Computer Science & Engineering"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="prof-year" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Current Year
            </label>
            <select
              id="prof-year"
              value={currentYear}
              onChange={(e) => setCurrentYear(e.target.value as AcademicYear)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
              <option value="Graduate">Graduate</option>
            </select>
          </div>

          <div>
            <label htmlFor="prof-level" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Experience Level
            </label>
            <select
              id="prof-level"
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="Beginner">Beginner (Building fundamentals)</option>
              <option value="Intermediate">Intermediate (Built 1–2 projects)</option>
              <option value="Advanced">Advanced (Internship or production experience)</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="prof-goal" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Primary Career Goal
          </label>
          <input
            id="prof-goal"
            list="career-goal-options"
            maxLength={120}
            value={careerGoal}
            onChange={(e) => setCareerGoal(e.target.value)}
            placeholder="Select or type your target role (e.g. AI Engineer)"
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <datalist id="career-goal-options">
            {CAREER_PATHS.map((c) => (
              <option key={c.id} value={c.title} />
            ))}
          </datalist>
        </div>

        {/* Technical Skills */}
        <div className="space-y-2.5">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Technical Skills ({technicalSkills.length}/25)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill(skillInput);
                }
              }}
              placeholder="Type a skill (e.g. Python) and press Add"
              className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={() => addSkill(skillInput)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>
          {technicalSkills.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {technicalSkills.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => setTechnicalSkills((prev) => prev.filter((s) => s !== skill))}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-xs font-medium text-indigo-800 dark:text-indigo-200 cursor-pointer"
                >
                  <span>{skill}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {SUGGESTED_SKILLS.filter((s) => !technicalSkills.includes(s)).slice(0, 8).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => addSkill(s)}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer"
              >
                + {s}
              </button>
            ))}
          </div>
        </div>

        {/* Areas of Interest */}
        <div className="space-y-2.5">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Areas of Interest ({interests.length}/15)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={interestInput}
              onChange={(e) => setInterestInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addInterest(interestInput);
                }
              }}
              placeholder="Type an interest (e.g. Artificial Intelligence)"
              className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={() => addInterest(interestInput)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>
          {interests.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {interests.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setInterests((prev) => prev.filter((s) => s !== item))}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-xs font-medium text-sky-800 dark:text-sky-200 cursor-pointer"
                >
                  <span>{item}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {SUGGESTED_INTERESTS.filter((s) => !interests.includes(s)).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => addInterest(s)}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 hover:border-sky-400 hover:text-sky-600 dark:hover:text-sky-300 transition-colors cursor-pointer"
              >
                + {s}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Profile
          </button>
        </div>
      </form>
    </div>
  );
}
