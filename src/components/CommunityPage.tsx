import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  EyeOff,
  Loader2,
  MessageSquarePlus,
  Send,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteCommunityPost,
  listCommunityPosts,
  logStudentActivity,
  moderateCommunityPostVisibility,
  saveCommunityPost,
} from '../services/firestoreService';
import type { CommunityCategory, CommunityPost } from '../types';

const CATEGORIES: CommunityCategory[] = [
  'Career Question',
  'Project Showcase',
  'Study Tips',
  'Interview Prep',
  'Resources',
];

export function CommunityPage() {
  const { user, profile, isAdmin } = useAuth();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<'All' | CommunityCategory>('All');
  const [composerOpen, setComposerOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CommunityCategory>('Career Question');
  const [content, setContent] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listCommunityPosts(user?.uid, isAdmin);
      setPosts(list);
    } catch (err) {
      console.error('Failed to load community posts:', err);
    } finally {
      setLoading(false);
    }
  }, [user?.uid, isAdmin]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    if (!title.trim() || !content.trim()) {
      setError('Please enter both a post title and message.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await saveCommunityPost(
        user.uid,
        {
          authorName: profile?.fullName || user.displayName || 'Student',
          authorBranch: profile?.branch || profile?.currentYear || 'College Student',
          category,
          title,
          content,
          tags: tagsInput
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        },
        true
      );
      setPosts((prev) => [created, ...prev]);
      await logStudentActivity(user.uid, 'profile', `Shared Community Post: ${created.title}`, created.category);
      setTitle('');
      setContent('');
      setTagsInput('');
      setComposerOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish post.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (postId: string) => {
    await deleteCommunityPost(postId);
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  const handleToggleVisibility = async (post: CommunityPost) => {
    if (!isAdmin) return;
    const next = post.visibility === 'public' ? 'hidden' : 'public';
    await moderateCommunityPostVisibility(post.id, next);
    setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, visibility: next } : p)));
  };

  const visiblePosts = useMemo(
    () =>
      posts.filter((p) => selectedCategory === 'All' || p.category === selectedCategory),
    [posts, selectedCategory]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
            Student Community
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Share study notes, ask career questions, and discuss projects with verified Student Hub members.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setComposerOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer shrink-0"
        >
          <MessageSquarePlus className="w-4 h-4" />
          {composerOpen ? 'Close Composer' : 'New Post'}
        </button>
      </div>

      {/* Composer */}
      {composerOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-[#0F172A] p-6 space-y-4"
        >
          <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
            Share with the Community
          </h3>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Post Title
              </label>
              <input
                type="text"
                required
                maxLength={150}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="How are you balancing DSA prep with semester projects?"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CommunityCategory)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Details
            </label>
            <textarea
              required
              rows={4}
              maxLength={2000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your question, resource recommendation, or reflection..."
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Optional tags (comma-separated, e.g. React, Internships)"
              className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Publish Post
            </button>
          </div>
        </form>
      )}

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 w-fit">
        {(['All', ...CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              selectedCategory === cat
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Feed */}
      {loading ? (
        <div className="flex items-center gap-2 py-10 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading community posts...
        </div>
      ) : visiblePosts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-8 text-center space-y-3">
          <Users className="w-6 h-6 text-indigo-500 mx-auto" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No community posts in this category yet. Start the first discussion for fellow students.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visiblePosts.map((post) => {
            const isAuthor = user?.uid === post.uid;
            return (
              <div
                key={post.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-3"
              >
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-900 dark:text-white">{post.authorName}</span>
                    {post.authorBranch && (
                      <>
                        <span>·</span>
                        <span>{post.authorBranch}</span>
                      </>
                    )}
                    <span>·</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-medium">{post.category}</span>
                    {post.visibility === 'hidden' && (
                      <span className="text-amber-600 dark:text-amber-400 font-semibold">(Hidden by Admin)</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleToggleVisibility(post)}
                        title={post.visibility === 'public' ? 'Hide post' : 'Restore post'}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {post.visibility === 'public' ? (
                          <>
                            <EyeOff className="w-3 h-3" /> Hide
                          </>
                        ) : (
                          <>
                            <Shield className="w-3 h-3" /> Restore
                          </>
                        )}
                      </button>
                    )}
                    {(isAuthor || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => handleDelete(post.id)}
                        aria-label={`Delete post ${post.title}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  {post.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {post.content}
                </p>

                {post.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {post.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
