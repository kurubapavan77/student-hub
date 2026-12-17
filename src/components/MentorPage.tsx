import React, { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  MessageSquarePlus,
  Send,
  Trash2,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteMentorChatThread,
  listMentorChats,
  logStudentActivity,
  saveMentorChatThread,
} from '../services/firestoreService';
import type { MentorChatThread, MentorMessage } from '../types';

interface MentorPageProps {
  initialPrompt?: string | null;
  onClearInitialPrompt: () => void;
}

function FormattedText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;

        if (line.startsWith('### ') || line.startsWith('## ') || line.startsWith('# ')) {
          const clean = line.replace(/^#{1,3}\s+/, '');
          return (
            <h4 key={idx} className="font-display font-bold text-slate-900 dark:text-white pt-1">
              {clean}
            </h4>
          );
        }

        if (line.startsWith('- ') || line.startsWith('* ')) {
          const content = line.slice(2);
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-indigo-500 mt-1.5 text-[10px]">●</span>
              <span>{renderInlineBold(content)}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

function renderInlineBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

const STARTER_QUESTIONS = [
  'Which career path best fits my branch and current skills?',
  'Suggest 2 practical projects I can build this semester.',
  'Create a simple 4-week study plan for my career goal.',
  'How should I prepare for technical internship interviews?',
];

export function MentorPage({ initialPrompt, onClearInitialPrompt }: MentorPageProps) {
  const { user, profile, getIdToken } = useAuth();
  const [threads, setThreads] = useState<MentorChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MentorMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const initialHandledRef = useRef(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function load() {
      setLoadingThreads(true);
      try {
        const list = await listMentorChats(user!.uid);
        if (!cancelled) {
          setThreads(list);
          if (list.length > 0 && !initialPrompt) {
            setActiveThreadId(list[0].id);
            setMessages(list[0].messages);
          }
        }
      } catch (err) {
        console.error('Failed to load mentor chats:', err);
      } finally {
        if (!cancelled) setLoadingThreads(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [user, initialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || sending || !user) return;
    setError(null);

    const userMsg: MentorMessage = {
      id: `m_${Date.now()}_u`,
      role: 'user',
      content: clean,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setSending(true);

    try {
      const token = await getIdToken();
      const res = await fetch('/api/ai/mentor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: clean,
          history: messages.slice(-14).map((m) => ({ role: m.role, content: m.content })),
          profile: profile ?? {
            fullName: user.displayName || 'Student',
          },
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Failed to get response from AI Career Mentor.');
      }

      const assistantMsg: MentorMessage = {
        id: `m_${Date.now()}_a`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
      };

      const finalMessages = [...nextMessages, assistantMsg].slice(-60);
      setMessages(finalMessages);

      const isNew = !activeThreadId;
      const title =
        threads.find((t) => t.id === activeThreadId)?.title ||
        clean.slice(0, 60) + (clean.length > 60 ? '...' : '');

      const saved = await saveMentorChatThread(
        user.uid,
        {
          id: activeThreadId || '',
          title,
          messages: finalMessages,
        },
        isNew
      );

      setActiveThreadId(saved.id);
      setThreads((prev) => {
        const filtered = prev.filter((t) => t.id !== saved.id);
        return [saved, ...filtered];
      });

      if (isNew) {
        await logStudentActivity(user.uid, 'mentor', 'Started AI Mentor Session', title);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Career Mentor.');
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (initialPrompt && !initialHandledRef.current && user) {
      initialHandledRef.current = true;
      setActiveThreadId(null);
      setMessages([]);
      sendMessage(initialPrompt);
      onClearInitialPrompt();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt, user]);

  const startNewChat = () => {
    setActiveThreadId(null);
    setMessages([]);
    setError(null);
  };

  const selectThread = (thread: MentorChatThread) => {
    setActiveThreadId(thread.id);
    setMessages(thread.messages);
    setError(null);
  };

  const handleDeleteThread = async (chatId: string) => {
    if (!user) return;
    try {
      await deleteMentorChatThread(user.uid, chatId);
      setThreads((prev) => prev.filter((t) => t.id !== chatId));
      if (activeThreadId === chatId) {
        startNewChat();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete conversation.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[calc(100dvh-10rem)]">
      {/* Conversations Sidebar */}
      <div className="order-2 lg:order-1 lg:col-span-4 xl:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-4 flex flex-col gap-4">
        <button
          type="button"
          onClick={startNewChat}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <MessageSquarePlus className="w-4 h-4" />
          New Mentor Conversation
        </button>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs font-semibold text-slate-900 dark:text-white">
            Active Student Context
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {profile?.branch || 'Branch unset'} · {profile?.currentYear || 'Year unset'}
          </p>
          <p className="text-xs text-indigo-600 dark:text-indigo-400 truncate">
            Goal: {profile?.careerGoal || 'General Exploration'}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 min-h-[180px]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 px-1">
            Saved Conversations
          </p>
          {loadingThreads ? (
            <div className="space-y-2 pt-2">
              <div className="h-9 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
              <div className="h-9 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
            </div>
          ) : threads.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 px-1 pt-2">
              No saved mentor threads yet. Ask your first question to begin.
            </p>
          ) : (
            threads.map((thread) => (
              <div
                key={thread.id}
                className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                  activeThreadId === thread.id
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectThread(thread)}
                  className="flex-1 text-left truncate cursor-pointer"
                >
                  {thread.title}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteThread(thread.id)}
                  aria-label="Delete conversation"
                  className="opacity-60 hover:opacity-100 text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat Viewport */}
      <div className="order-1 lg:order-2 lg:col-span-8 xl:col-span-9 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-display font-bold text-slate-900 dark:text-white">
              Personal AI Career Mentor
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Clear explanations, project guidance, and interview prep personalized to your profile. Never fabricates job offers or guarantees outcomes.
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5 min-h-[380px] max-h-[62vh]">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto py-8 space-y-6">
              <div className="w-24 h-20 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                <img
                  src="/src/assets/images/mentor_pathway_visual_1796784851448.jpg"
                  alt="AI Career Mentor pathway visual"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                  Ask anything about careers, skills, projects, or internships
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Your mentor already knows your saved skills ({profile?.technicalSkills?.slice(0, 4).join(', ') || 'none added yet'}) and career goal ({profile?.careerGoal || 'open exploration'}).
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="text-left p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-2xl px-4 py-3.5 ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-medium opacity-75 mb-1">
                    {msg.role === 'user' ? (
                      <>
                        <UserCircle2 className="w-3.5 h-3.5" />
                        <span>You</span>
                      </>
                    ) : (
                      <span>AI Career Mentor</span>
                    )}
                  </div>
                  {msg.role === 'user' ? (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <FormattedText text={msg.content} />
                  )}
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex justify-start">
              <div className="rounded-2xl px-4 py-3 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                Thinking through your profile and question...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="mx-6 mb-3 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-end gap-3"
        >
          <textarea
            rows={2}
            maxLength={3000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage(input);
              }
            }}
            placeholder="Ask your AI Career Mentor about skills, projects, roadmaps, resumes, or interview prep..."
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
