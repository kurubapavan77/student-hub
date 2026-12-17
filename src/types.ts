export type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type AcademicYear = '' | '1st Year' | '2nd Year' | '3rd Year' | '4th Year' | 'Graduate';
export type ThemeMode = 'light' | 'dark';
export type OpportunityVisibility = 'public' | 'draft' | 'archived';

export interface StudentProfile {
  uid: string;
  fullName: string;
  email: string;
  collegeName: string;
  branch: string;
  currentYear: AcademicYear;
  technicalSkills: string[];
  interests: string[];
  careerGoal: string;
  experienceLevel: ExperienceLevel;
  themePreference: ThemeMode;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CourseOpportunity {
  id: string;
  title: string;
  provider: string;
  category: string;
  level: ExperienceLevel;
  duration: string;
  officialUrl: string;
  description: string;
  skills: string[];
  isFree: boolean;
  visibility: OpportunityVisibility;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HackathonOpportunity {
  id: string;
  title: string;
  organizer: string;
  mode: 'Online' | 'In-Person' | 'Hybrid';
  deadline: string;
  prizeSummary: string;
  officialUrl: string;
  description: string;
  themes: string[];
  eligibility: string;
  visibility: OpportunityVisibility;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InternshipOpportunity {
  id: string;
  title: string;
  organization: string;
  location: string;
  category: string;
  verificationStatus:
    | 'Verified Official Portal'
    | 'Seasonal Cycle — Verify Deadlines'
    | 'Cycle Closed / Check Next Cohort';
  officialUrl: string;
  sourceNote: string;
  eligibility: string[];
  requiredSkills: string[];
  applicationGuidance: string[];
  visibility: OpportunityVisibility;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ScholarshipOpportunity {
  id: string;
  title: string;
  provider: string;
  amountSummary: string;
  deadline: string;
  region: string;
  officialUrl: string;
  description: string;
  eligibility: string[];
  visibility: OpportunityVisibility;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentProject {
  id: string;
  uid: string;
  authorName: string;
  title: string;
  summary: string;
  category: string;
  techStack: string[];
  repoUrl: string;
  demoUrl: string;
  visibility: 'public' | 'private';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type BookmarkItemType =
  | 'internship'
  | 'course'
  | 'hackathon'
  | 'scholarship'
  | 'project'
  | 'career';

export type BookmarkStatus = 'saved' | 'preparing' | 'applied' | 'completed';

export interface UserBookmark {
  id: string;
  uid: string;
  itemType: BookmarkItemType;
  itemId: string;
  title: string;
  subtitle: string;
  url: string;
  status: BookmarkStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserNotification {
  id: string;
  uid: string;
  type: 'welcome' | 'opportunity' | 'roadmap' | 'community' | 'system';
  title: string;
  message: string;
  actionRoute: string;
  read: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type CommunityCategory =
  | 'Career Question'
  | 'Project Showcase'
  | 'Study Tips'
  | 'Interview Prep'
  | 'Resources';

export interface CommunityPost {
  id: string;
  uid: string;
  authorName: string;
  authorBranch: string;
  category: CommunityCategory;
  title: string;
  content: string;
  tags: string[];
  visibility: 'public' | 'hidden';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoadmapTask {
  id: string;
  title: string;
  resource: string;
  project: string;
  completed: boolean;
}

export interface RoadmapStage {
  id: string;
  stageNumber: number;
  title: string;
  duration: string;
  focus: string;
  topics: string[];
  tasks: RoadmapTask[];
}

export interface LearningRoadmap {
  id: string;
  uid: string;
  targetCareer: string;
  branch: string;
  currentYear: string;
  summary: string;
  stages: RoadmapStage[];
  completedTasksCount: number;
  totalTasksCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AssessmentAnswer {
  questionId: string;
  topic: string;
  question: string;
  score: number; // 1 to 5
  selectedLabel: string;
}

export interface ImprovementStep {
  phase: string;
  action: string;
  practiceProject: string;
  estimatedTime: string;
}

export interface SkillAssessment {
  id: string;
  uid: string;
  targetRole: string;
  overallLevel: 'Foundational' | 'Developing' | 'Proficient' | 'Industry-Ready';
  answers: AssessmentAnswer[];
  strengths: string[];
  skillGaps: string[];
  recommendedTopics: string[];
  improvementPlan: ImprovementStep[];
  disclaimer: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ResumeEducation {
  institution: string;
  degree: string;
  branch: string;
  graduationYear: string;
  gpa: string;
}

export interface ResumeProject {
  name: string;
  techStack: string;
  description: string;
  link: string;
}

export interface ResumeInternship {
  role: string;
  organization: string;
  duration: string;
  highlights: string;
}

export interface StudentResume {
  id: string;
  uid: string;
  title: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  summary: string;
  education: ResumeEducation[];
  skills: string[];
  projects: ResumeProject[];
  internships: ResumeInternship[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MentorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface MentorChatThread {
  id: string;
  uid: string;
  title: string;
  messages: MentorMessage[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedInternship {
  id: string;
  uid: string;
  title: string;
  organization: string;
  status: 'saved' | 'preparing' | 'applied';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentActivity {
  id: string;
  uid: string;
  type: 'roadmap' | 'assessment' | 'resume' | 'mentor' | 'internship' | 'profile';
  title: string;
  detail: string;
  createdAt?: unknown;
}

export type AppRoute =
  | 'landing'
  | 'signup'
  | 'login'
  | 'forgot-password'
  | 'dashboard'
  | 'profile'
  | 'mentor'
  | 'careers'
  | 'roadmap'
  | 'assessment'
  | 'internships'
  | 'explore'
  | 'projects'
  | 'community'
  | 'resume'
  | 'settings';
