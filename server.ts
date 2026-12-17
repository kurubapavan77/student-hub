import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

dotenv.config();

// Load firebase-applet-config.json safely without JSON import assertions
const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
let firebaseProjectId = '';
if (fs.existsSync(configPath)) {
  try {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { projectId?: string };
    if (raw.projectId && raw.projectId !== 'remixed-project-id') {
      firebaseProjectId = raw.projectId;
    }
  } catch (err) {
    console.error('Failed to read firebase-applet-config.json:', err);
  }
}

// Initialize Firebase Admin ONLY for ID token verification (requires no IAM role)
if (firebaseProjectId) {
  if (!getApps().length) {
    initializeApp({ projectId: firebaseProjectId });
  } else {
    getApp();
  }
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const GEMINI_MODEL = 'gemini-4-hydrogen';

interface AuthenticatedRequest extends Request {
  authUser?: {
    uid: string;
    email?: string;
    emailVerified: boolean;
  };
}

async function requireFirebaseAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required. Please sign in again.' });
      return;
    }
    const idToken = authHeader.slice('Bearer '.length).trim();
    if (!idToken || idToken.length > 4096) {
      res.status(401).json({ error: 'Invalid authentication token.' });
      return;
    }
    if (!firebaseProjectId) {
      res.status(503).json({ error: 'Firebase project is not configured on the server.' });
      return;
    }
    const decoded = await getAuth().verifyIdToken(idToken);
    if (!decoded.email_verified) {
      res.status(403).json({ error: 'Please verify your email address before using AI mentor features.' });
      return;
    }
    req.authUser = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: Boolean(decoded.email_verified),
    };
    next();
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unauthorized';
    res.status(401).json({ error: 'Session verification failed. Please sign in again.', details: msg });
  }
}

function sanitizeString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeStringArray(val: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function formatProfileContext(profile: Record<string, unknown> | undefined): string {
  if (!profile) return 'No profile details provided yet.';
  const fullName = sanitizeString(profile.fullName, 100) || 'Student';
  const college = sanitizeString(profile.collegeName, 150) || 'Not specified';
  const branch = sanitizeString(profile.branch, 100) || 'Not specified';
  const year = sanitizeString(profile.currentYear, 40) || 'Not specified';
  const careerGoal = sanitizeString(profile.careerGoal, 120) || 'Exploring options';
  const level = sanitizeString(profile.experienceLevel, 40) || 'Beginner';
  const skills = sanitizeStringArray(profile.technicalSkills, 25, 60);
  const interests = sanitizeStringArray(profile.interests, 15, 60);

  return [
    `Name: ${fullName}`,
    `College: ${college}`,
    `Branch / Major: ${branch}`,
    `Current Academic Year: ${year}`,
    `Experience Level: ${level}`,
    `Primary Career Goal: ${careerGoal}`,
    `Current Technical Skills: ${skills.length ? skills.join(', ') : 'None listed yet'}`,
    `Areas of Interest: ${interests.length ? interests.join(', ') : 'None listed yet'}`,
  ].join('\n');
}

function extractGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('API_KEY_INVALID') || raw.includes('GEMINI_API_KEY') || !process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message: 'Gemini API key is missing or invalid. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI service rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 502,
    message: 'Unable to reach the AI mentor service right now. Please try again.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'student-hub-api' });
  });

  // 1. AI Career Mentor Chat Endpoint (Context-aware, grounded, simple English)
  app.post('/api/ai/mentor', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'Gemini API key is not configured in Settings > Secrets.' });
        return;
      }

      const body = req.body as {
        message?: unknown;
        history?: unknown;
        profile?: Record<string, unknown>;
      };

      const userMessage = sanitizeString(body.message, 3000);
      if (!userMessage) {
        res.status(400).json({ error: 'Please enter a question or message for your AI Career Mentor.' });
        return;
      }

      const rawHistory = Array.isArray(body.history) ? body.history.slice(-16) : [];
      const historyContents = rawHistory
        .filter(
          (item): item is { role: string; content: string } =>
            Boolean(item && typeof item === 'object' && typeof (item as { content?: unknown }).content === 'string')
        )
        .map((item) => ({
          role: item.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: sanitizeString(item.content, 3000) }],
        }));

      const profileSummary = formatProfileContext(body.profile);

      const systemInstruction = [
        'You are the Student Hub AI Career Mentor—a warm, practical, honest senior engineering & career mentor for college students.',
        'Student Profile Context:',
        profileSummary,
        '',
        'Core Communication Rules:',
        '1. Use simple, clear English. Break difficult technical concepts into intuitive steps and relatable examples.',
        '2. Personalize every recommendation to the student’s branch, academic year, existing skills, interests, and career goal.',
        '3. Help with career path exploration, required skills, tailored learning roadmaps, practical portfolio projects, resume clarity, industry trends, and internship/interview preparation.',
        '4. Strict Honesty Guardrails: NEVER invent fake job openings, fake companies, or fabricated application links. NEVER promise or guarantee employment, salary figures, or career outcomes. Be transparent about trade-offs and realistic effort.',
        '5. Format responses cleanly with short headings or concise bullet points so students can scan and act immediately.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          ...historyContents,
          { role: 'user', parts: [{ text: userMessage }] },
        ],
        config: {
          systemInstruction,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'The AI mentor returned an empty response. Please try rephrasing your question.' });
        return;
      }

      res.json({ reply });
    } catch (error) {
      console.error('AI Mentor error:', error);
      const { status, message } = extractGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 2. Personalized Learning Roadmap Generator (Structured JSON Schema)
  app.post('/api/ai/roadmap', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'Gemini API key is not configured in Settings > Secrets.' });
        return;
      }

      const body = req.body as {
        targetCareer?: unknown;
        branch?: unknown;
        currentYear?: unknown;
        existingSkills?: unknown;
        interests?: unknown;
        weeklyHours?: unknown;
      };

      const targetCareer = sanitizeString(body.targetCareer, 120);
      if (!targetCareer) {
        res.status(400).json({ error: 'Please specify a target career goal to generate a roadmap.' });
        return;
      }

      const branch = sanitizeString(body.branch, 100) || 'Computer Science / Engineering';
      const currentYear = sanitizeString(body.currentYear, 40) || '2nd Year';
      const existingSkills = sanitizeStringArray(body.existingSkills, 25, 60);
      const interests = sanitizeStringArray(body.interests, 15, 60);
      const weeklyHours = Math.min(40, Math.max(3, Number(body.weeklyHours) || 10));

      const prompt = [
        `Create a practical, personalized learning roadmap for a college student:`,
        `- Target Career: ${targetCareer}`,
        `- Academic Branch: ${branch}`,
        `- Current Year: ${currentYear}`,
        `- Existing Skills: ${existingSkills.length ? existingSkills.join(', ') : 'Starting from fundamentals'}`,
        `- Areas of Interest: ${interests.length ? interests.join(', ') : targetCareer}`,
        `- Weekly Study Budget: ~${weeklyHours} hours/week`,
        '',
        'Create 4 sequential stages (from foundation/bridge to portfolio & internship readiness).',
        'Each stage must have 3–4 concrete, actionable tasks with a real learning resource suggestion (e.g. official docs, MDN, roadmap.sh, CS50, fast.ai, freeCodeCamp) and a practical mini-project.',
        'Do not repeat basics the student already knows well unless needed as a bridge. Use clear, encouraging language without guaranteeing job offers.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction: 'You are an expert curriculum designer for university technology students. Output clean, realistic, actionable learning stages.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: '2-3 sentence personalized overview explaining how the roadmap fits the student background.',
              },
              stages: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stageNumber: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    focus: { type: Type.STRING },
                    topics: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    tasks: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          title: { type: Type.STRING },
                          resource: { type: Type.STRING },
                          project: { type: Type.STRING },
                        },
                        required: ['title', 'resource', 'project'],
                      },
                    },
                  },
                  required: ['stageNumber', 'title', 'duration', 'focus', 'topics', 'tasks'],
                },
              },
            },
            required: ['summary', 'stages'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        summary?: string;
        stages?: Array<{
          stageNumber: number;
          title: string;
          duration: string;
          focus: string;
          topics: string[];
          tasks: Array<{ title: string; resource: string; project: string }>;
        }>;
      };

      if (!parsed.summary || !Array.isArray(parsed.stages) || parsed.stages.length === 0) {
        res.status(502).json({ error: 'Received an incomplete roadmap from the AI service. Please try again.' });
        return;
      }

      res.json(parsed);
    } catch (error) {
      console.error('AI Roadmap error:', error);
      const { status, message } = extractGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 3. Skills Assessment Analysis & Improvement Plan
  app.post('/api/ai/assessment', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'Gemini API key is not configured in Settings > Secrets.' });
        return;
      }

      const body = req.body as {
        targetRole?: unknown;
        answers?: unknown;
        profile?: Record<string, unknown>;
      };

      const targetRole = sanitizeString(body.targetRole, 120);
      if (!targetRole || !Array.isArray(body.answers) || body.answers.length === 0) {
        res.status(400).json({ error: 'Target role and assessment answers are required.' });
        return;
      }

      const sanitizedAnswers = body.answers
        .slice(0, 20)
        .filter((a): a is { topic: string; question: string; score: number; selectedLabel: string } => Boolean(a && typeof a === 'object'))
        .map((a) => ({
          topic: sanitizeString(a.topic, 80),
          question: sanitizeString(a.question, 200),
          score: Math.min(5, Math.max(1, Number(a.score) || 1)),
          selectedLabel: sanitizeString(a.selectedLabel, 80),
        }));

      const avg = sanitizedAnswers.reduce((sum, a) => sum + a.score, 0) / sanitizedAnswers.length;
      const profileSummary = formatProfileContext(body.profile);

      const prompt = [
        `Evaluate this student's self-reported skills assessment for the target role: ${targetRole}.`,
        `Average rating: ${avg.toFixed(2)} / 5.0`,
        '',
        'Student Context:',
        profileSummary,
        '',
        'Assessment Responses:',
        ...sanitizedAnswers.map((a) => `- ${a.topic} (${a.question}): ${a.score}/5 (${a.selectedLabel})`),
        '',
        'Provide:',
        '1. overallLevel strictly one of: "Foundational", "Developing", "Proficient", "Industry-Ready"',
        '2. strengths (2–4 concise points)',
        '3. skillGaps (2–4 priority areas to strengthen)',
        '4. recommendedTopics (4–6 specific study topics)',
        '5. improvementPlan (3–4 structured steps with phase, concrete action, small practice project, and estimatedTime)',
        '6. disclaimer (1 clear sentence reminding the student this is a self-reflection guide for learning focus, not a prediction or guarantee of hiring outcomes).',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction: 'You are an encouraging, objective technical mentor evaluating a student skill check-in. Never frame results as deterministic or guaranteed career outcomes.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallLevel: {
                type: Type.STRING,
                enum: ['Foundational', 'Developing', 'Proficient', 'Industry-Ready'],
              },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              skillGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendedTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvementPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phase: { type: Type.STRING },
                    action: { type: Type.STRING },
                    practiceProject: { type: Type.STRING },
                    estimatedTime: { type: Type.STRING },
                  },
                  required: ['phase', 'action', 'practiceProject', 'estimatedTime'],
                },
              },
              disclaimer: { type: Type.STRING },
            },
            required: ['overallLevel', 'strengths', 'skillGaps', 'recommendedTopics', 'improvementPlan', 'disclaimer'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
      res.json(parsed);
    } catch (error) {
      console.error('AI Assessment error:', error);
      const { status, message } = extractGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 4. AI Resume Content Polisher (Strictly Grounded in Student's Real Input)
  app.post('/api/ai/resume', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'Gemini API key is not configured in Settings > Secrets.' });
        return;
      }

      const body = req.body as {
        targetRole?: unknown;
        fullName?: unknown;
        education?: unknown;
        skills?: unknown;
        projects?: unknown;
        internships?: unknown;
      };

      const targetRole = sanitizeString(body.targetRole, 120) || 'Software / Technology Intern';
      const fullName = sanitizeString(body.fullName, 100) || 'Student';
      const skills = sanitizeStringArray(body.skills, 40, 60);
      const education = Array.isArray(body.education) ? body.education.slice(0, 5) : [];
      const projects = Array.isArray(body.projects) ? body.projects.slice(0, 10) : [];
      const internships = Array.isArray(body.internships) ? body.internships.slice(0, 10) : [];

      const prompt = [
        `Polish and clarify the resume copy for ${fullName}, targeting: ${targetRole}.`,
        'CRITICAL INTEGRITY RULE: Use ONLY the facts, technologies, projects, and internship experiences provided below. NEVER invent awards, metrics, percentages, job titles, companies, or skills the student did not provide.',
        '',
        `Skills: ${skills.join(', ') || 'None provided'}`,
        `Education: ${JSON.stringify(education)}`,
        `Projects: ${JSON.stringify(projects)}`,
        `Internships: ${JSON.stringify(internships)}`,
        '',
        'Return:',
        '- summary: A crisp 2–3 sentence professional student summary grounded strictly in their education, skills, and projects.',
        '- polishedProjects: Array matching the exact count and names of input projects, with clearer, action-verb descriptions (no fabricated numbers).',
        '- polishedInternships: Array matching the exact count and roles of input internships, with concise, impactful bullet highlights (no fabricated facts).',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction: 'You are an honest university career center resume editor. Improve clarity, action verbs, and structure while strictly preserving factual accuracy.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              polishedProjects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    description: { type: Type.STRING },
                  },
                  required: ['name', 'description'],
                },
              },
              polishedInternships: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    role: { type: Type.STRING },
                    highlights: { type: Type.STRING },
                  },
                  required: ['role', 'highlights'],
                },
              },
            },
            required: ['summary', 'polishedProjects', 'polishedInternships'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
      res.json(parsed);
    } catch (error) {
      console.error('AI Resume error:', error);
      const { status, message } = extractGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  // Frontend serving (Vite dev middleware in dev, static dist in production)
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Student Hub server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
