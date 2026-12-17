import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Loader2,
  Plus,
  Printer,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  listResumes,
  logStudentActivity,
  saveResume,
} from '../services/firestoreService';
import type {
  ResumeEducation,
  ResumeInternship,
  ResumeProject,
  StudentResume,
} from '../types';

export function ResumeBuilderPage() {
  const { user, profile, getIdToken } = useAuth();
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [title, setTitle] = useState('Software & Tech Internship Resume');
  const [fullName, setFullName] = useState(profile?.fullName || user?.displayName || '');
  const [email, setEmail] = useState(profile?.email || user?.email || '');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [github, setGithub] = useState('');
  const [summary, setSummary] = useState('');
  const [skillsText, setSkillsText] = useState((profile?.technicalSkills || []).join(', '));
  const [education, setEducation] = useState<ResumeEducation[]>([
    {
      institution: profile?.collegeName || '',
      degree: 'B.Tech / B.S.',
      branch: profile?.branch || 'Computer Science',
      graduationYear: '',
      gpa: '',
    },
  ]);
  const [projects, setProjects] = useState<ResumeProject[]>([
    { name: '', techStack: '', description: '', link: '' },
  ]);
  const [internships, setInternships] = useState<ResumeInternship[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const list = await listResumes(user!.uid);
        if (!cancelled && list.length > 0) {
          const r = list[0];
          setResumeId(r.id);
          setTitle(r.title);
          setFullName(r.fullName);
          setEmail(r.email);
          setPhone(r.phone);
          setLocation(r.location);
          setLinkedin(r.linkedin);
          setGithub(r.github);
          setSummary(r.summary);
          setSkillsText(r.skills.join(', '));
          setEducation(r.education.length ? r.education : []);
          setProjects(r.projects.length ? r.projects : []);
          setInternships(r.internships);
        }
      } catch (err) {
        console.error('Failed to load resumes:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const parsedSkills = skillsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 40);

  const handleSave = async () => {
    if (!user) return;
    if (!fullName.trim() || !email.trim()) {
      setError('Full name and email are required on your resume.');
      return;
    }
    setError(null);
    setStatusMsg(null);
    setSaving(true);
    try {
      const isNew = !resumeId;
      const saved = await saveResume(
        user.uid,
        {
          id: resumeId || '',
          title: title.trim() || 'Student Resume',
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          location: location.trim(),
          linkedin: linkedin.trim(),
          github: github.trim(),
          summary: summary.trim(),
          education: education.filter((e) => e.institution.trim() || e.degree.trim()),
          skills: parsedSkills,
          projects: projects.filter((p) => p.name.trim() || p.description.trim()),
          internships: internships.filter((i) => i.role.trim() || i.organization.trim()),
        },
        isNew
      );
      setResumeId(saved.id);
      setStatusMsg('Resume saved securely to your Student Hub account.');
      await logStudentActivity(user.uid, 'resume', 'Saved Resume Draft', saved.title);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save resume.');
    } finally {
      setSaving(false);
    }
  };

  const handlePolishWithAI = async () => {
    if (!user) return;
    setError(null);
    setStatusMsg(null);
    setPolishing(true);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/ai/resume', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetRole: profile?.careerGoal || title,
          fullName: fullName.trim(),
          education,
          skills: parsedSkills,
          projects: projects.filter((p) => p.name.trim() || p.description.trim()),
          internships: internships.filter((i) => i.role.trim() || i.organization.trim()),
        }),
      });

      const data = (await res.json()) as {
        summary?: string;
        polishedProjects?: Array<{ name: string; description: string }>;
        polishedInternships?: Array<{ role: string; highlights: string }>;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || 'Could not refine resume content.');
      }

      if (data.summary) setSummary(data.summary);

      if (Array.isArray(data.polishedProjects) && data.polishedProjects.length > 0) {
        setProjects((prev) =>
          prev.map((p, idx) => ({
            ...p,
            description: data.polishedProjects?.[idx]?.description || p.description,
          }))
        );
      }

      if (Array.isArray(data.polishedInternships) && data.polishedInternships.length > 0) {
        setInternships((prev) =>
          prev.map((i, idx) => ({
            ...i,
            highlights: data.polishedInternships?.[idx]?.highlights || i.highlights,
          }))
        );
      }

      setStatusMsg('AI refined your summary and project descriptions using only your entered facts. Review and click Save.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI polish failed.');
    } finally {
      setPolishing(false);
    }
  };

  const handleDownloadHtml = () => {
    const htmlDoc = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${fullName || 'Student'} - Resume</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; max-width: 780px; margin: 32px auto; padding: 0 24px; line-height: 1.45; }
  h1 { margin: 0 0 4px; font-size: 24px; }
  .contact { font-size: 12px; color: #475569; margin-bottom: 18px; }
  h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin: 18px 0 8px; }
  .item { margin-bottom: 10px; }
  .row { display: flex; justify-content: space-between; font-weight: bold; font-size: 13px; }
  .sub { font-size: 12px; color: #475569; }
  p { margin: 4px 0; font-size: 13px; }
</style>
</head>
<body>
  <h1>${escapeHtml(fullName || 'Student Name')}</h1>
  <div class="contact">${[email, phone, location, linkedin, github].filter(Boolean).map(escapeHtml).join(' | ')}</div>
  ${summary ? `<h2>Summary</h2><p>${escapeHtml(summary)}</p>` : ''}
  ${
    education.some((e) => e.institution)
      ? `<h2>Education</h2>${education
          .filter((e) => e.institution || e.degree)
          .map(
            (e) =>
              `<div class="item"><div class="row"><span>${escapeHtml(e.institution)}</span><span>${escapeHtml(e.graduationYear)}</span></div><div class="sub">${escapeHtml(e.degree)}${e.branch ? ` — ${escapeHtml(e.branch)}` : ''}${e.gpa ? ` · GPA: ${escapeHtml(e.gpa)}` : ''}</div></div>`
          )
          .join('')}`
      : ''
  }
  ${parsedSkills.length ? `<h2>Technical Skills</h2><p>${parsedSkills.map(escapeHtml).join(', ')}</p>` : ''}
  ${
    projects.some((p) => p.name)
      ? `<h2>Projects</h2>${projects
          .filter((p) => p.name || p.description)
          .map(
            (p) =>
              `<div class="item"><div class="row"><span>${escapeHtml(p.name)}</span><span class="sub">${escapeHtml(p.techStack)}</span></div><p>${escapeHtml(p.description)}</p></div>`
          )
          .join('')}`
      : ''
  }
  ${
    internships.some((i) => i.role || i.organization)
      ? `<h2>Experience</h2>${internships
          .filter((i) => i.role || i.organization)
          .map(
            (i) =>
              `<div class="item"><div class="row"><span>${escapeHtml(i.role)} — ${escapeHtml(i.organization)}</span><span class="sub">${escapeHtml(i.duration)}</span></div><p>${escapeHtml(i.highlights)}</p></div>`
          )
          .join('')}`
      : ''
  }
</body>
</html>`;
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(fullName || 'student').toLowerCase().replace(/[^a-z0-9]+/g, '_')}_resume.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-8 animate-pulse space-y-4">
        <div className="h-6 w-48 bg-slate-100 dark:bg-slate-800 rounded" />
        <div className="h-40 bg-slate-100 dark:bg-slate-800 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
            Resume Builder
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Enter your real education, skills, projects, and internships. AI refines your wording without ever inventing achievements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={polishing}
            onClick={handlePolishWithAI}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200 text-xs font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors cursor-pointer disabled:opacity-60"
          >
            {polishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Refine Copy with AI
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save Resume
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / PDF
          </button>
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="no-print p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {error && (
        <div className="no-print p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Editor Column */}
        <div className="no-print xl:col-span-6 space-y-5">
          {/* Contact */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              Personal & Contact Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone (optional)"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, Country"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
              <input
                type="text"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                placeholder="LinkedIn URL"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
              <input
                type="text"
                value={github}
                onChange={(e) => setGithub(e.target.value)}
                placeholder="GitHub URL"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Professional Summary
              </label>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="2–3 crisp sentences summarizing your degree, core skills, and target internship."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
          </div>

          {/* Education */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
                Education
              </h3>
              <button
                type="button"
                onClick={() =>
                  setEducation((prev) => [
                    ...prev,
                    { institution: '', degree: '', branch: '', graduationYear: '', gpa: '' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Education
              </button>
            </div>
            {education.map((edu, idx) => (
              <div key={idx} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={edu.institution}
                    onChange={(e) =>
                      setEducation((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, institution: e.target.value } : x))
                      )
                    }
                    placeholder="College / University"
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                  <input
                    type="text"
                    value={edu.degree}
                    onChange={(e) =>
                      setEducation((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, degree: e.target.value } : x))
                      )
                    }
                    placeholder="Degree (e.g. B.Tech)"
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                  <input
                    type="text"
                    value={edu.branch}
                    onChange={(e) =>
                      setEducation((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, branch: e.target.value } : x))
                      )
                    }
                    placeholder="Branch / Major"
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={edu.graduationYear}
                      onChange={(e) =>
                        setEducation((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, graduationYear: e.target.value } : x))
                        )
                      }
                      placeholder="Grad Year (e.g. 2027)"
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    />
                    <input
                      type="text"
                      value={edu.gpa}
                      onChange={(e) =>
                        setEducation((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, gpa: e.target.value } : x))
                        )
                      }
                      placeholder="GPA"
                      className="w-20 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Skills */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-2.5">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              Technical Skills (comma-separated)
            </h3>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Python, TypeScript, React, SQL, Git, Docker"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          {/* Projects */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
                Projects
              </h3>
              <button
                type="button"
                onClick={() =>
                  setProjects((prev) => [
                    ...prev,
                    { name: '', techStack: '', description: '', link: '' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Project
              </button>
            </div>
            {projects.map((proj, idx) => (
              <div key={idx} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={proj.name}
                    onChange={(e) =>
                      setProjects((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                      )
                    }
                    placeholder="Project Title"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setProjects((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove project"
                    className="p-2 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <input
                  type="text"
                  value={proj.techStack}
                  onChange={(e) =>
                    setProjects((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, techStack: e.target.value } : x))
                    )
                  }
                  placeholder="Tech Stack (e.g. React, Node.js, PostgreSQL)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
                <textarea
                  rows={2}
                  value={proj.description}
                  onChange={(e) =>
                    setProjects((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x))
                    )
                  }
                  placeholder="Describe what you built and how it works."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
            ))}
          </div>

          {/* Internships */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
                Internship / Experience (optional)
              </h3>
              <button
                type="button"
                onClick={() =>
                  setInternships((prev) => [
                    ...prev,
                    { role: '', organization: '', duration: '', highlights: '' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Experience
              </button>
            </div>
            {internships.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No internships yet? Add academic projects above—first-year and second-year resumes focus primarily on projects and coursework.
              </p>
            ) : (
              internships.map((item, idx) => (
                <div key={idx} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={item.role}
                      onChange={(e) =>
                        setInternships((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x))
                        )
                      }
                      placeholder="Role Title"
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setInternships((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove internship"
                      className="p-2 text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={item.organization}
                      onChange={(e) =>
                        setInternships((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, organization: e.target.value } : x))
                        )
                      }
                      placeholder="Organization"
                      className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    />
                    <input
                      type="text"
                      value={item.duration}
                      onChange={(e) =>
                        setInternships((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, duration: e.target.value } : x))
                        )
                      }
                      placeholder="May 2026 – Jul 2026"
                      className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={item.highlights}
                    onChange={(e) =>
                      setInternships((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, highlights: e.target.value } : x))
                      )
                    }
                    placeholder="Key contributions and engineering work completed"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Live Print-Ready Resume Preview */}
        <div className="xl:col-span-6">
          <div className="print-resume rounded-2xl border border-slate-200 dark:border-slate-700 bg-white text-slate-900 p-8 sm:p-10 space-y-5 shadow-sm">
            <div className="border-b border-slate-300 pb-4">
              <h1 className="text-2xl font-display font-bold text-slate-900">
                {fullName || 'Your Name'}
              </h1>
              <p className="text-xs text-slate-600 mt-1 break-words">
                {[email, phone, location, linkedin, github].filter(Boolean).join(' · ') ||
                  'email@university.edu · City · GitHub'}
              </p>
            </div>

            {summary && (
              <div className="space-y-1">
                <h2 className="text-xs font-display font-bold tracking-wider uppercase text-slate-700 border-b border-slate-200 pb-1">
                  Summary
                </h2>
                <p className="text-xs text-slate-700 leading-relaxed">{summary}</p>
              </div>
            )}

            {education.some((e) => e.institution || e.degree) && (
              <div className="space-y-2">
                <h2 className="text-xs font-display font-bold tracking-wider uppercase text-slate-700 border-b border-slate-200 pb-1">
                  Education
                </h2>
                {education
                  .filter((e) => e.institution || e.degree)
                  .map((e, idx) => (
                    <div key={idx} className="text-xs">
                      <div className="flex justify-between font-semibold text-slate-900">
                        <span>{e.institution || 'University'}</span>
                        <span>{e.graduationYear}</span>
                      </div>
                      <p className="text-slate-600">
                        {e.degree}
                        {e.branch ? ` in ${e.branch}` : ''}
                        {e.gpa ? ` · GPA: ${e.gpa}` : ''}
                      </p>
                    </div>
                  ))}
              </div>
            )}

            {parsedSkills.length > 0 && (
              <div className="space-y-1">
                <h2 className="text-xs font-display font-bold tracking-wider uppercase text-slate-700 border-b border-slate-200 pb-1">
                  Technical Skills
                </h2>
                <p className="text-xs text-slate-700 leading-relaxed">{parsedSkills.join(', ')}</p>
              </div>
            )}

            {projects.some((p) => p.name || p.description) && (
              <div className="space-y-2.5">
                <h2 className="text-xs font-display font-bold tracking-wider uppercase text-slate-700 border-b border-slate-200 pb-1">
                  Projects
                </h2>
                {projects
                  .filter((p) => p.name || p.description)
                  .map((p, idx) => (
                    <div key={idx} className="text-xs space-y-0.5">
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold text-slate-900">{p.name || 'Project'}</span>
                        <span className="text-slate-500 font-mono text-[11px]">{p.techStack}</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{p.description}</p>
                    </div>
                  ))}
              </div>
            )}

            {internships.some((i) => i.role || i.organization) && (
              <div className="space-y-2.5">
                <h2 className="text-xs font-display font-bold tracking-wider uppercase text-slate-700 border-b border-slate-200 pb-1">
                  Experience
                </h2>
                {internships
                  .filter((i) => i.role || i.organization)
                  .map((i, idx) => (
                    <div key={idx} className="text-xs space-y-0.5">
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          {i.role} {i.organization ? `— ${i.organization}` : ''}
                        </span>
                        <span className="text-slate-500">{i.duration}</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{i.highlights}</p>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
