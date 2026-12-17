import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Shield,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  OFFICIAL_STARTER_COURSES,
  OFFICIAL_STARTER_HACKATHONS,
  OFFICIAL_STARTER_SCHOLARSHIPS,
} from '../data/opportunities';
import {
  buildBookmarkDocId,
  createBookmark,
  deleteBookmark,
  deleteCourseOpportunity,
  deleteHackathonOpportunity,
  deleteScholarshipOpportunity,
  listCourses,
  listHackathons,
  listScholarships,
  listUserBookmarks,
  saveCourseOpportunity,
  saveHackathonOpportunity,
  saveScholarshipOpportunity,
  syncStarterCatalogForAdmin,
} from '../services/firestoreService';
import type {
  CourseOpportunity,
  ExperienceLevel,
  HackathonOpportunity,
  ScholarshipOpportunity,
  UserBookmark,
} from '../types';

type ExploreTab = 'courses' | 'hackathons' | 'scholarships';

export function ExploreOpportunitiesPage({ onRequireAuth }: { onRequireAuth?: () => void } = {}) {
  const { user, isAdmin } = useAuth();
  const [tab, setTab] = useState<ExploreTab>('courses');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<CourseOpportunity[]>([]);
  const [hackathons, setHackathons] = useState<HackathonOpportunity[]>([]);
  const [scholarships, setScholarships] = useState<ScholarshipOpportunity[]>([]);
  const [bookmarks, setBookmarks] = useState<Record<string, UserBookmark>>({});

  // Admin editor state
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formOrg, setFormOrg] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formMeta, setFormMeta] = useState('');
  const [formSecondary, setFormSecondary] = useState('');
  const [formLevel, setFormLevel] = useState<ExperienceLevel>('Beginner');
  const [formMode, setFormMode] = useState<'Online' | 'In-Person' | 'Hybrid'>('Online');
  const [formDescription, setFormDescription] = useState('');
  const [formTags, setFormTags] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dbCourses, dbHacks, dbSchols, dbBookmarks] = await Promise.all([
        listCourses(isAdmin),
        listHackathons(isAdmin),
        listScholarships(isAdmin),
        user ? listUserBookmarks(user.uid) : Promise.resolve([]),
      ]);

      setCourses(
        dbCourses.length > 0
          ? dbCourses
          : OFFICIAL_STARTER_COURSES.map((c) => ({ ...c, createdBy: 'official' }))
      );
      setHackathons(
        dbHacks.length > 0
          ? dbHacks
          : OFFICIAL_STARTER_HACKATHONS.map((h) => ({ ...h, createdBy: 'official' }))
      );
      setScholarships(
        dbSchols.length > 0
          ? dbSchols
          : OFFICIAL_STARTER_SCHOLARSHIPS.map((s) => ({ ...s, createdBy: 'official' }))
      );

      const bmMap: Record<string, UserBookmark> = {};
      for (const bm of dbBookmarks) {
        bmMap[bm.id] = bm;
      }
      setBookmarks(bmMap);
    } catch (err) {
      console.error('Failed to load opportunities:', err);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleBookmark = async (
    itemType: 'course' | 'hackathon' | 'scholarship',
    itemId: string,
    title: string,
    subtitle: string,
    url: string
  ) => {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    const docId = buildBookmarkDocId(user.uid, itemType, itemId);
    if (bookmarks[docId]) {
      await deleteBookmark(docId);
      setBookmarks((prev) => {
        const next = { ...prev };
        delete next[docId];
        return next;
      });
    } else {
      const created = await createBookmark(user.uid, itemType, itemId, title, subtitle, url, 'saved');
      setBookmarks((prev) => ({ ...prev, [created.id]: created }));
    }
  };

  const handleAdminSyncCatalog = async () => {
    if (!user || !isAdmin) return;
    setSavingAdmin(true);
    setSyncMessage(null);
    try {
      const res = await syncStarterCatalogForAdmin(user.uid);
      setSyncMessage(`Synced ${res.created} verified catalog entries to Firestore.`);
      await loadData();
    } catch (err) {
      setSyncMessage(err instanceof Error ? err.message : 'Unable to sync catalog.');
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleAdminCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setSavingAdmin(true);
    setSyncMessage(null);
    const parsedTags = formTags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (tab === 'courses') {
        await saveCourseOpportunity(
          user.uid,
          {
            id: '',
            title: formTitle,
            provider: formOrg,
            category: formMeta || 'Computer Science',
            level: formLevel,
            duration: formSecondary || 'Self-Paced',
            officialUrl: formUrl,
            description: formDescription,
            skills: parsedTags,
            isFree: true,
            visibility: 'public',
          },
          true
        );
      } else if (tab === 'hackathons') {
        await saveHackathonOpportunity(
          user.uid,
          {
            id: '',
            title: formTitle,
            organizer: formOrg,
            mode: formMode,
            deadline: formMeta || 'See official portal',
            prizeSummary: formSecondary || 'Recognition & Mentorship',
            officialUrl: formUrl,
            description: formDescription,
            themes: parsedTags,
            eligibility: 'Open to eligible college students',
            visibility: 'public',
          },
          true
        );
      } else {
        await saveScholarshipOpportunity(
          user.uid,
          {
            id: '',
            title: formTitle,
            provider: formOrg,
            amountSummary: formMeta || 'See official portal',
            deadline: formSecondary || 'Verify dates',
            region: 'Global',
            officialUrl: formUrl,
            description: formDescription,
            eligibility: parsedTags.length ? parsedTags : ['Verify eligibility on official portal'],
            visibility: 'public',
          },
          true
        );
      }
      setShowAdminModal(false);
      setFormTitle('');
      setFormOrg('');
      setFormUrl('');
      setFormMeta('');
      setFormSecondary('');
      setFormDescription('');
      setFormTags('');
      await loadData();
    } catch (err) {
      setSyncMessage(err instanceof Error ? err.message : 'Failed to publish opportunity.');
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleAdminDelete = async (type: ExploreTab, id: string) => {
    if (!isAdmin) return;
    if (type === 'courses') await deleteCourseOpportunity(id);
    if (type === 'hackathons') await deleteHackathonOpportunity(id);
    if (type === 'scholarships') await deleteScholarshipOpportunity(id);
    await loadData();
  };

  const q = search.trim().toLowerCase();

  const filteredCourses = useMemo(
    () =>
      courses.filter(
        (c) =>
          !q ||
          c.title.toLowerCase().includes(q) ||
          c.provider.toLowerCase().includes(q) ||
          c.skills.some((s) => s.toLowerCase().includes(q))
      ),
    [courses, q]
  );

  const filteredHackathons = useMemo(
    () =>
      hackathons.filter(
        (h) =>
          !q ||
          h.title.toLowerCase().includes(q) ||
          h.organizer.toLowerCase().includes(q) ||
          h.themes.some((t) => t.toLowerCase().includes(q))
      ),
    [hackathons, q]
  );

  const filteredScholarships = useMemo(
    () =>
      scholarships.filter(
        (s) =>
          !q ||
          s.title.toLowerCase().includes(q) ||
          s.provider.toLowerCase().includes(q) ||
          s.region.toLowerCase().includes(q)
      ),
    [scholarships, q]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
            Courses, Hackathons & Scholarships
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Curated official university courses, global student hackathons, and verified scholarship portals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles, skills, orgs..."
              className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={handleAdminSyncCatalog}
                disabled={savingAdmin}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-indigo-300 dark:border-indigo-700 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Sync Starter Catalog
              </button>
              <button
                type="button"
                onClick={() => setShowAdminModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add {tab === 'courses' ? 'Course' : tab === 'hackathons' ? 'Hackathon' : 'Scholarship'}
              </button>
            </>
          )}
        </div>
      </div>

      {isAdmin && (
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/30 px-4 py-3 flex items-center justify-between gap-4 text-xs text-indigo-900 dark:text-indigo-200">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>
              Administrator access verified. You can publish, sync, or remove entries in Firestore collections.
            </span>
          </div>
          {syncMessage && <span className="font-semibold">{syncMessage}</span>}
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 w-fit">
        {[
          { id: 'courses' as const, label: `Courses (${filteredCourses.length})`, icon: BookOpen },
          { id: 'hackathons' as const, label: `Hackathons (${filteredHackathons.length})`, icon: Trophy },
          { id: 'scholarships' as const, label: `Scholarships (${filteredScholarships.length})`, icon: Award },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading curated resources...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {tab === 'courses' &&
            filteredCourses.map((course) => {
              const bmId = user ? buildBookmarkDocId(user.uid, 'course', course.id) : '';
              const isSaved = Boolean(bmId && bookmarks[bmId]);
              return (
                <div
                  key={course.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="truncate">{course.provider}</span>
                      <span className="shrink-0 font-medium text-indigo-600 dark:text-indigo-400">
                        {course.level} · {course.duration}
                      </span>
                    </div>
                    <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                      {course.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {course.description}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {course.skills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={course.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                    >
                      Open Course
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          toggleBookmark('course', course.id, course.title, course.provider, course.officialUrl)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {isSaved ? (
                          <>
                            <BookmarkCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                            Saved
                          </>
                        ) : (
                          <>
                            <Bookmark className="w-3.5 h-3.5" />
                            Bookmark
                          </>
                        )}
                      </button>
                      {isAdmin && course.createdBy !== 'official' && (
                        <button
                          type="button"
                          onClick={() => handleAdminDelete('courses', course.id)}
                          aria-label={`Delete ${course.title}`}
                          className="p-2 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

          {tab === 'hackathons' &&
            filteredHackathons.map((hack) => {
              const bmId = user ? buildBookmarkDocId(user.uid, 'hackathon', hack.id) : '';
              const isSaved = Boolean(bmId && bookmarks[bmId]);
              return (
                <div
                  key={hack.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="truncate">{hack.organizer}</span>
                      <span className="shrink-0 font-medium text-indigo-600 dark:text-indigo-400">
                        {hack.mode} · {hack.deadline}
                      </span>
                    </div>
                    <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                      {hack.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {hack.description}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Eligibility: {hack.eligibility}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {hack.themes.map((t) => (
                        <span
                          key={t}
                          className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={hack.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                    >
                      Official Event Site
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          toggleBookmark('hackathon', hack.id, hack.title, hack.organizer, hack.officialUrl)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {isSaved ? (
                          <>
                            <BookmarkCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                            Saved
                          </>
                        ) : (
                          <>
                            <Bookmark className="w-3.5 h-3.5" />
                            Bookmark
                          </>
                        )}
                      </button>
                      {isAdmin && hack.createdBy !== 'official' && (
                        <button
                          type="button"
                          onClick={() => handleAdminDelete('hackathons', hack.id)}
                          aria-label={`Delete ${hack.title}`}
                          className="p-2 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

          {tab === 'scholarships' &&
            filteredScholarships.map((schol) => {
              const bmId = user ? buildBookmarkDocId(user.uid, 'scholarship', schol.id) : '';
              const isSaved = Boolean(bmId && bookmarks[bmId]);
              return (
                <div
                  key={schol.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="truncate">{schol.provider}</span>
                      <span className="shrink-0 font-medium text-emerald-700 dark:text-emerald-400">
                        {schol.region} · {schol.deadline}
                      </span>
                    </div>
                    <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                      {schol.title}
                    </h3>
                    <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      Support: {schol.amountSummary}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {schol.description}
                    </p>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                      {schol.eligibility.map((e) => (
                        <li key={e}>• {e}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={schol.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                    >
                      Official Scholarship Portal
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          toggleBookmark('scholarship', schol.id, schol.title, schol.provider, schol.officialUrl)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {isSaved ? (
                          <>
                            <BookmarkCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                            Saved
                          </>
                        ) : (
                          <>
                            <Bookmark className="w-3.5 h-3.5" />
                            Bookmark
                          </>
                        )}
                      </button>
                      {isAdmin && schol.createdBy !== 'official' && (
                        <button
                          type="button"
                          onClick={() => handleAdminDelete('scholarships', schol.id)}
                          aria-label={`Delete ${schol.title}`}
                          className="p-2 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Admin Add Opportunity Modal */}
      {showAdminModal && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                Publish Verified {tab === 'courses' ? 'Course' : tab === 'hackathons' ? 'Hackathon' : 'Scholarship'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdminCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Title</label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {tab === 'hackathons' ? 'Organizer' : 'Provider'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={formOrg}
                    onChange={(e) => setFormOrg(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Official URL (https://...)
                  </label>
                  <input
                    type="url"
                    required
                    maxLength={400}
                    value={formUrl}
                    onChange={(e) => setFormUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {tab === 'courses' ? 'Category' : tab === 'hackathons' ? 'Deadline' : 'Award Summary'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={formMeta}
                    onChange={(e) => setFormMeta(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  {tab === 'courses' ? (
                    <>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Level</label>
                      <select
                        value={formLevel}
                        onChange={(e) => setFormLevel(e.target.value as ExperienceLevel)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </>
                  ) : tab === 'hackathons' ? (
                    <>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Mode</label>
                      <select
                        value={formMode}
                        onChange={(e) => setFormMode(e.target.value as 'Online' | 'In-Person' | 'Hybrid')}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      >
                        <option value="Online">Online</option>
                        <option value="Hybrid">Hybrid</option>
                        <option value="In-Person">In-Person</option>
                      </select>
                    </>
                  ) : (
                    <>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Deadline</label>
                      <input
                        type="text"
                        maxLength={80}
                        value={formSecondary}
                        onChange={(e) => setFormSecondary(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      />
                    </>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
                <textarea
                  required
                  rows={3}
                  maxLength={1000}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {tab === 'scholarships' ? 'Eligibility Notes (comma-separated)' : 'Skills / Themes (comma-separated)'}
                </label>
                <input
                  type="text"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  placeholder="Python, Machine Learning, Cloud"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdminModal(false)}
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
                  Publish to Firestore
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
