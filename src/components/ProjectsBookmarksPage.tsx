import React, { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  FolderGit2,
  Globe,
  Loader2,
  Lock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteBookmark,
  deleteStudentProject,
  listStudentProjects,
  listUserBookmarks,
  logStudentActivity,
  saveStudentProject,
  updateBookmarkStatus,
} from '../services/firestoreService';
import type { BookmarkStatus, StudentProject, UserBookmark } from '../types';

export function ProjectsBookmarksPage() {
  const { user, profile } = useAuth();
  const [projects, setProjects] = useState<StudentProject[]>([]);
  const [bookmarks, setBookmarks] = useState<UserBookmark[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('AI & Machine Learning');
  const [summary, setSummary] = useState('');
  const [techInput, setTechInput] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [projList, bmList] = await Promise.all([
        listStudentProjects(user.uid),
        listUserBookmarks(user.uid),
      ]);
      setProjects(projList);
      setBookmarks(bmList);
    } catch (err) {
      console.error('Failed to load projects/bookmarks:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setSaving(true);
    try {
      const created = await saveStudentProject(
        user.uid,
        {
          id: '',
          authorName: profile?.fullName || user.displayName || 'Student',
          title,
          summary,
          category,
          techStack: techInput
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          repoUrl,
          demoUrl,
          visibility,
        },
        true
      );
      setProjects((prev) => [created, ...prev]);
      await logStudentActivity(user.uid, 'profile', `Added Project: ${created.title}`, created.category);
      setShowModal(false);
      setTitle('');
      setSummary('');
      setTechInput('');
      setRepoUrl('');
      setDemoUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    await deleteStudentProject(projectId);
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
  };

  const handleBookmarkStatus = async (bmId: string, status: BookmarkStatus) => {
    await updateBookmarkStatus(bmId, status);
    setBookmarks((prev) => prev.map((b) => (b.id === bmId ? { ...b, status } : b)));
  };

  const handleDeleteBookmark = async (bmId: string) => {
    await deleteBookmark(bmId);
    setBookmarks((prev) => prev.filter((b) => b.id !== bmId));
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
            Projects & Saved Bookmarks
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Track your portfolio builds and manage your saved courses, hackathons, scholarships, and internships.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Student Project
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-10 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading your workspace...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Student Projects */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                Student Projects ({projects.length})
              </h3>
            </div>

            {projects.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-8 text-center space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  No projects added yet. Showcase your college builds or keep private drafts here.
                </p>
                <button
                  type="button"
                  onClick={() => setShowModal(true)}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Create Your First Project
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {projects.map((proj) => {
                  const isOwn = proj.uid === user?.uid;
                  return (
                    <div
                      key={proj.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-medium text-indigo-600 dark:text-indigo-400">{proj.category}</span>
                          <span>·</span>
                          <span>by {proj.authorName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                            {proj.visibility === 'public' ? (
                              <>
                                <Globe className="w-3.5 h-3.5" /> Public
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5" /> Private
                              </>
                            )}
                          </span>
                          {isOwn && (
                            <button
                              type="button"
                              onClick={() => handleDeleteProject(proj.id)}
                              aria-label={`Delete ${proj.title}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <h4 className="text-base font-display font-bold text-slate-900 dark:text-white">
                        {proj.title}
                      </h4>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {proj.summary}
                      </p>

                      {proj.techStack.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {proj.techStack.map((tech) => (
                            <span
                              key={tech}
                              className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}

                      {(proj.repoUrl || proj.demoUrl) && (
                        <div className="flex flex-wrap gap-3 pt-2">
                          {proj.repoUrl && (
                            <a
                              href={proj.repoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                            >
                              Source Repository <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {proj.demoUrl && (
                            <a
                              href={proj.demoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                            >
                              Live Demo <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Saved Bookmarks */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                Saved Bookmarks ({bookmarks.length})
              </h3>
            </div>

            {bookmarks.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 text-xs text-slate-500 dark:text-slate-400">
                Bookmark courses, hackathons, internships, or scholarships from the directory to track them here.
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] divide-y divide-slate-200 dark:divide-slate-800">
                {bookmarks.map((bm) => (
                  <div key={bm.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                          {bm.itemType}
                        </p>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {bm.title}
                        </p>
                        {bm.subtitle && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {bm.subtitle}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteBookmark(bm.id)}
                        aria-label={`Remove ${bm.title}`}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={bm.status}
                        onChange={(e) => handleBookmarkStatus(bm.id, e.target.value as BookmarkStatus)}
                        className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
                      >
                        <option value="saved">Saved</option>
                        <option value="preparing">Preparing</option>
                        <option value="applied">Applied</option>
                        <option value="completed">Completed</option>
                      </select>

                      {bm.url && (
                        <a
                          href={bm.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          Open <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Project Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                Add Student Project
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Project Title</label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Campus Study Planner"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Visibility</label>
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as 'public' | 'private')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  >
                    <option value="public">Public Showcase</option>
                    <option value="private">Private Draft</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Summary</label>
                <textarea
                  required
                  rows={3}
                  maxLength={1000}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Describe the problem you solved and what you built..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Tech Stack (comma-separated)
                </label>
                <input
                  type="text"
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  placeholder="React, TypeScript, Firebase"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Repo URL (optional)</label>
                  <input
                    type="url"
                    maxLength={300}
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    placeholder="https://github.com/..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Demo URL (optional)</label>
                  <input
                    type="url"
                    maxLength={300}
                    value={demoUrl}
                    onChange={(e) => setDemoUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
