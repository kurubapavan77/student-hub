import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { VERIFIED_INTERNSHIPS, type VerifiedInternship } from '../data/internships';
import {
  buildBookmarkDocId,
  createBookmark,
  deleteBookmark,
  deleteInternshipOpportunity,
  listInternshipsCatalog,
  listSavedInternships,
  logStudentActivity,
  removeSavedInternship,
  saveInternshipBookmark,
  saveInternshipOpportunity,
  updateBookmarkStatus,
  updateSavedInternshipStatus,
} from '../services/firestoreService';
import type { InternshipOpportunity, SavedInternship } from '../types';

const STATUS_FILTERS = [
  'All',
  'Verified Official Portal',
  'Seasonal Cycle — Verify Deadlines',
  'Cycle Closed / Check Next Cohort',
] as const;

type DisplayInternship = VerifiedInternship & { isFirestoreManaged?: boolean };

export function InternshipsPage({ onRequireAuth }: { onRequireAuth?: () => void } = {}) {
  const { user, isAdmin } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [savedMap, setSavedMap] = useState<Record<string, SavedInternship>>({});
  const [dbInternships, setDbInternships] = useState<InternshipOpportunity[]>([]);
  const [selectedId, setSelectedId] = useState<string>(VERIFIED_INTERNSHIPS[0].id);

  // Admin modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [location, setLocation] = useState('Remote');
  const [category, setCategory] = useState('Software & Cloud');
  const [verificationStatus, setVerificationStatus] =
    useState<InternshipOpportunity['verificationStatus']>('Verified Official Portal');
  const [officialUrl, setOfficialUrl] = useState('');
  const [sourceNote, setSourceNote] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [eligibilityText, setEligibilityText] = useState('');

  const loadInternshipsAndSaved = useCallback(async () => {
    try {
      const [dbList, savedList] = await Promise.all([
        listInternshipsCatalog(isAdmin),
        user ? listSavedInternships(user.uid) : Promise.resolve([]),
      ]);
      setDbInternships(dbList);
      const map: Record<string, SavedInternship> = {};
      for (const item of savedList) map[item.id] = item;
      setSavedMap(map);
    } catch (err) {
      console.error('Failed to load internships:', err);
    }
  }, [isAdmin, user]);

  useEffect(() => {
    loadInternshipsAndSaved();
  }, [loadInternshipsAndSaved]);

  const combinedInternships: DisplayInternship[] = useMemo(() => {
    const byId = new Map<string, DisplayInternship>();
    for (const staticItem of VERIFIED_INTERNSHIPS) {
      byId.set(staticItem.id, staticItem);
    }
    for (const dbItem of dbInternships) {
      if (dbItem.visibility !== 'public' && !isAdmin) continue;
      const existing = byId.get(dbItem.id);
      byId.set(dbItem.id, {
        id: dbItem.id,
        title: dbItem.title,
        organization: dbItem.organization,
        category: (dbItem.category as VerifiedInternship['category']) || 'Software & Cloud',
        location: dbItem.location,
        verificationStatus: dbItem.verificationStatus,
        sourceNote: dbItem.sourceNote,
        eligibility: dbItem.eligibility,
        requiredSkills: dbItem.requiredSkills,
        applicationGuidance: dbItem.applicationGuidance,
        resumeTips: existing?.resumeTips ?? ['Highlight authentic college projects and GitHub repositories matching required skills.'],
        interviewPrep: existing?.interviewPrep ?? ['Review fundamentals, problem solving, and walkthroughs of your code samples.'],
        officialUrl: dbItem.officialUrl,
        isFirestoreManaged: true,
      });
    }
    return Array.from(byId.values());
  }, [dbInternships, isAdmin]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return combinedInternships.filter((item) => {
      const statusOk = statusFilter === 'All' || item.verificationStatus === statusFilter;
      const textOk =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.organization.toLowerCase().includes(q) ||
        item.requiredSkills.some((s) => s.toLowerCase().includes(q));
      return statusOk && textOk;
    });
  }, [combinedInternships, search, statusFilter]);

  const activeItem: DisplayInternship =
    filtered.find((i) => i.id === selectedId) ||
    combinedInternships.find((i) => i.id === selectedId) ||
    filtered[0] ||
    combinedInternships[0];

  const toggleBookmark = async (item: DisplayInternship) => {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    const existing = savedMap[item.id];
    const topBookmarkId = buildBookmarkDocId(user.uid, 'internship', item.id);

    if (existing) {
      await Promise.all([
        removeSavedInternship(user.uid, item.id),
        deleteBookmark(topBookmarkId).catch(() => undefined),
      ]);
      setSavedMap((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    } else {
      const [created] = await Promise.all([
        saveInternshipBookmark(user.uid, item.id, item.title, item.organization, 'saved'),
        createBookmark(
          user.uid,
          'internship',
          item.id,
          item.title,
          item.organization,
          item.officialUrl,
          'saved'
        ).catch(() => undefined),
      ]);
      setSavedMap((prev) => ({ ...prev, [item.id]: created }));
      await logStudentActivity(user.uid, 'internship', `Bookmarked ${item.title}`, item.organization);
    }
  };

  const changeStatus = async (itemId: string, status: SavedInternship['status']) => {
    if (!user) return;
    const topBookmarkId = buildBookmarkDocId(user.uid, 'internship', itemId);
    await Promise.all([
      updateSavedInternshipStatus(user.uid, itemId, status),
      updateBookmarkStatus(topBookmarkId, status).catch(() => undefined),
    ]);
    setSavedMap((prev) => ({
      ...prev,
      [itemId]: { ...prev[itemId], status },
    }));
  };

  const handleAdminAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setSavingAdmin(true);
    try {
      const created = await saveInternshipOpportunity(
        user.uid,
        {
          id: '',
          title,
          organization,
          location,
          category,
          verificationStatus,
          officialUrl,
          sourceNote,
          eligibility: eligibilityText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          requiredSkills: skillsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          applicationGuidance: ['Review requirements directly on the official organization portal before applying.'],
          visibility: 'public',
        },
        true
      );
      setShowAddModal(false);
      setTitle('');
      setOrganization('');
      setOfficialUrl('');
      setSourceNote('');
      setSkillsText('');
      setEligibilityText('');
      setSelectedId(created.id);
      await loadInternshipsAndSaved();
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleAdminDelete = async (internshipId: string) => {
    if (!isAdmin) return;
    await deleteInternshipOpportunity(internshipId);
    await loadInternshipsAndSaved();
  };

  const isClosed = activeItem.verificationStatus === 'Cycle Closed / Check Next Cohort';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
            Verified Internship & Fellowship Portals
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Official university & open-source student programs with transparent eligibility, prep checklists, and explicit cohort status labels.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter programs or skills..."
              className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Internship
            </button>
          )}
        </div>
      </div>

      {/* Verification Filter */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800">
        {STATUS_FILTERS.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === st
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Program List */}
        <div className="lg:col-span-5 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] text-sm text-slate-500">
              No programs match your filter.
            </div>
          ) : (
            filtered.map((item) => {
              const isSelected = activeItem.id === item.id;
              const isSaved = Boolean(savedMap[item.id]);
              const closedItem = item.verificationStatus === 'Cycle Closed / Check Next Cohort';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 dark:border-indigo-500'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400 truncate">
                      {item.organization}
                    </span>
                    {isSaved && (
                      <span className="text-indigo-600 dark:text-indigo-400 font-medium shrink-0">
                        Saved · {savedMap[item.id].status}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-display font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </p>
                  <p
                    className={`text-xs font-medium ${
                      closedItem
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {item.verificationStatus}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Program Details */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 sm:p-8 space-y-6">
          <div className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {activeItem.organization} · {activeItem.location}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  isClosed
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {isClosed ? <AlertCircle className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                {activeItem.verificationStatus}
              </span>
            </div>

            <div className="flex items-start justify-between gap-3">
              <h3 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
                {activeItem.title}
              </h3>
              {isAdmin && activeItem.isFirestoreManaged && (
                <button
                  type="button"
                  onClick={() => handleAdminDelete(activeItem.id)}
                  title="Remove Firestore internship"
                  className="p-2 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {activeItem.sourceNote}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={activeItem.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
              >
                Open Official Portal
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                onClick={() => toggleBookmark(activeItem)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
              >
                {savedMap[activeItem.id] ? (
                  <>
                    <BookmarkCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    Saved to Tracker
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" />
                    Save Opportunity
                  </>
                )}
              </button>

              {savedMap[activeItem.id] && (
                <select
                  aria-label="Application preparation status"
                  value={savedMap[activeItem.id].status}
                  onChange={(e) =>
                    changeStatus(activeItem.id, e.target.value as SavedInternship['status'])
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
                >
                  <option value="saved">Status: Saved</option>
                  <option value="preparing">Status: Preparing</option>
                  <option value="applied">Status: Applied</option>
                </select>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              Eligibility Criteria
            </h4>
            <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
              {activeItem.eligibility.map((e) => (
                <li key={e} className="flex items-start gap-2">
                  <span className="text-indigo-500 mt-1 text-xs">●</span>
                  <span>{e}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              Required Skills
            </h4>
            <div className="flex flex-wrap gap-2">
              {activeItem.requiredSkills.map((sk) => (
                <span
                  key={sk}
                  className="px-3 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200"
                >
                  {sk}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              Application Guidance
            </h4>
            <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
              {activeItem.applicationGuidance.map((g) => (
                <li key={g} className="flex items-start gap-2">
                  <span className="text-indigo-500 mt-1 text-xs">●</span>
                  <span>{g}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-2">
              <h4 className="text-sm font-display font-bold text-slate-900 dark:text-white">
                Resume Preparation
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeItem.resumeTips.map((tip) => (
                  <li key={tip}>• {tip}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-display font-bold text-slate-900 dark:text-white">
                Interview Preparation
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeItem.interviewPrep.map((tip) => (
                  <li key={tip}>• {tip}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Admin Add Internship Modal */}
      {showAddModal && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                  Add Verified Internship
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdminAdd} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Program Title</label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Organization</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Location</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Official Portal URL</label>
                  <input
                    type="url"
                    required
                    maxLength={400}
                    value={officialUrl}
                    onChange={(e) => setOfficialUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Status Label</label>
                  <select
                    value={verificationStatus}
                    onChange={(e) =>
                      setVerificationStatus(e.target.value as InternshipOpportunity['verificationStatus'])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  >
                    <option value="Verified Official Portal">Verified Official Portal</option>
                    <option value="Seasonal Cycle — Verify Deadlines">Seasonal Cycle — Verify Deadlines</option>
                    <option value="Cycle Closed / Check Next Cohort">Cycle Closed / Check Next Cohort</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Source Note</label>
                <input
                  type="text"
                  required
                  maxLength={500}
                  value={sourceNote}
                  onChange={(e) => setSourceNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Required Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="Python, Git, Algorithms"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Eligibility Notes (one per line)
                </label>
                <textarea
                  rows={2}
                  value={eligibilityText}
                  onChange={(e) => setEligibilityText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAdmin}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {savingAdmin && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Publish Internship
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
