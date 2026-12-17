import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { VERIFIED_INTERNSHIPS } from '../data/internships';
import {
  OFFICIAL_STARTER_COURSES,
  OFFICIAL_STARTER_HACKATHONS,
  OFFICIAL_STARTER_SCHOLARSHIPS,
} from '../data/opportunities';
import type {
  AcademicYear,
  BookmarkItemType,
  BookmarkStatus,
  CommunityCategory,
  CommunityPost,
  CourseOpportunity,
  ExperienceLevel,
  HackathonOpportunity,
  InternshipOpportunity,
  LearningRoadmap,
  MentorChatThread,
  OpportunityVisibility,
  SavedInternship,
  ScholarshipOpportunity,
  SkillAssessment,
  StudentActivity,
  StudentProfile,
  StudentProject,
  StudentResume,
  ThemeMode,
  UserBookmark,
  UserNotification,
} from '../types';

export const BOOTSTRAP_ADMIN_EMAIL = 'kurubapavan77@gmail.com';

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

function clampString(val: string | undefined | null, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

function clampStringList(list: string[] | undefined, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((s) => s.trim().slice(0, maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function normalizeHttpUrl(val: string | undefined | null, maxLen: number, required = true): string {
  const cleaned = clampString(val, maxLen);
  if (!cleaned) {
    return required ? 'https://example.org' : '';
  }
  if (/^https?:\/\//i.test(cleaned)) {
    return cleaned;
  }
  return `https://${cleaned}`.slice(0, maxLen);
}

const VALID_YEARS: AcademicYear[] = ['', '1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'];
const VALID_LEVELS: ExperienceLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
const VALID_VISIBILITIES: OpportunityVisibility[] = ['public', 'draft', 'archived'];

// --- Admin Verification Check ---
export async function checkIsAdminUser(uid: string, email: string | null | undefined, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  if (email && email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// --- Student Profile ---
export async function getStudentProfile(uid: string): Promise<StudentProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as StudentProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertStudentProfile(
  uid: string,
  input: Partial<StudentProfile> & { email: string; fullName: string },
  isCreate: boolean
): Promise<StudentProfile> {
  const path = `users/${uid}`;
  const currentYear: AcademicYear = VALID_YEARS.includes(input.currentYear as AcademicYear)
    ? (input.currentYear as AcademicYear)
    : '';
  const experienceLevel: ExperienceLevel = VALID_LEVELS.includes(input.experienceLevel as ExperienceLevel)
    ? (input.experienceLevel as ExperienceLevel)
    : 'Beginner';
  const themePreference: ThemeMode = input.themePreference === 'dark' ? 'dark' : 'light';

  const basePayload = {
    uid: clampString(uid, 128),
    fullName: clampString(input.fullName, 100) || 'Student',
    email: clampString(input.email, 150),
    collegeName: clampString(input.collegeName, 150),
    branch: clampString(input.branch, 100),
    currentYear,
    technicalSkills: clampStringList(input.technicalSkills, 25, 60),
    interests: clampStringList(input.interests, 15, 60),
    careerGoal: clampString(input.careerGoal, 120),
    experienceLevel,
    themePreference,
  };

  try {
    const ref = doc(db, 'users', uid);
    if (isCreate) {
      await setDoc(ref, {
        ...basePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        fullName: basePayload.fullName,
        email: basePayload.email,
        collegeName: basePayload.collegeName,
        branch: basePayload.branch,
        currentYear: basePayload.currentYear,
        technicalSkills: basePayload.technicalSkills,
        interests: basePayload.interests,
        careerGoal: basePayload.careerGoal,
        experienceLevel: basePayload.experienceLevel,
        themePreference: basePayload.themePreference,
        updatedAt: serverTimestamp(),
      });
    }
    return basePayload;
  } catch (error) {
    handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function updateThemePreference(uid: string, themePreference: ThemeMode): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      themePreference,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Public & Admin Opportunity Collections (Courses, Hackathons, Internships, Scholarships) ---
export async function listCourses(includeAllForAdmin = false): Promise<CourseOpportunity[]> {
  const path = 'courses';
  try {
    const q = includeAllForAdmin
      ? query(collection(db, 'courses'), orderBy('updatedAt', 'desc'), limit(40))
      : query(collection(db, 'courses'), where('visibility', '==', 'public'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CourseOpportunity);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCourseOpportunity(
  adminUid: string,
  input: Omit<CourseOpportunity, 'createdBy' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<CourseOpportunity> {
  const id = isNew ? makeSafeId('course') : clampString(input.id, 128);
  const path = `courses/${id}`;
  const level: ExperienceLevel = VALID_LEVELS.includes(input.level) ? input.level : 'Beginner';
  const visibility: OpportunityVisibility = VALID_VISIBILITIES.includes(input.visibility)
    ? input.visibility
    : 'public';

  const payload: CourseOpportunity = {
    id,
    title: clampString(input.title, 150) || 'Untitled Course',
    provider: clampString(input.provider, 120) || 'Official Provider',
    category: clampString(input.category, 80) || 'Engineering',
    level,
    duration: clampString(input.duration, 60) || 'Self-Paced',
    officialUrl: normalizeHttpUrl(input.officialUrl, 400, true),
    description: clampString(input.description, 1000) || 'Course details available on official portal.',
    skills: clampStringList(input.skills, 15, 60),
    isFree: Boolean(input.isFree),
    visibility,
    createdBy: clampString(adminUid, 128),
  };

  try {
    const ref = doc(db, 'courses', id);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: payload.title,
        provider: payload.provider,
        category: payload.category,
        level: payload.level,
        duration: payload.duration,
        officialUrl: payload.officialUrl,
        description: payload.description,
        skills: payload.skills,
        isFree: payload.isFree,
        visibility: payload.visibility,
        updatedAt: serverTimestamp(),
      });
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCourseOpportunity(courseId: string): Promise<void> {
  const path = `courses/${courseId}`;
  try {
    await deleteDoc(doc(db, 'courses', courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listHackathons(includeAllForAdmin = false): Promise<HackathonOpportunity[]> {
  const path = 'hackathons';
  try {
    const q = includeAllForAdmin
      ? query(collection(db, 'hackathons'), orderBy('updatedAt', 'desc'), limit(40))
      : query(collection(db, 'hackathons'), where('visibility', '==', 'public'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as HackathonOpportunity);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveHackathonOpportunity(
  adminUid: string,
  input: Omit<HackathonOpportunity, 'createdBy' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<HackathonOpportunity> {
  const id = isNew ? makeSafeId('hack') : clampString(input.id, 128);
  const path = `hackathons/${id}`;
  const mode = input.mode === 'In-Person' || input.mode === 'Hybrid' ? input.mode : 'Online';
  const visibility: OpportunityVisibility = VALID_VISIBILITIES.includes(input.visibility)
    ? input.visibility
    : 'public';

  const payload: HackathonOpportunity = {
    id,
    title: clampString(input.title, 150) || 'Student Hackathon',
    organizer: clampString(input.organizer, 120) || 'Organizer',
    mode,
    deadline: clampString(input.deadline, 80) || 'Verify portal dates',
    prizeSummary: clampString(input.prizeSummary, 180),
    officialUrl: normalizeHttpUrl(input.officialUrl, 400, true),
    description: clampString(input.description, 1000) || 'Event overview on official website.',
    themes: clampStringList(input.themes, 10, 60),
    eligibility: clampString(input.eligibility, 240) || 'Open to enrolled students',
    visibility,
    createdBy: clampString(adminUid, 128),
  };

  try {
    const ref = doc(db, 'hackathons', id);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: payload.title,
        organizer: payload.organizer,
        mode: payload.mode,
        deadline: payload.deadline,
        prizeSummary: payload.prizeSummary,
        officialUrl: payload.officialUrl,
        description: payload.description,
        themes: payload.themes,
        eligibility: payload.eligibility,
        visibility: payload.visibility,
        updatedAt: serverTimestamp(),
      });
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteHackathonOpportunity(hackathonId: string): Promise<void> {
  const path = `hackathons/${hackathonId}`;
  try {
    await deleteDoc(doc(db, 'hackathons', hackathonId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listInternshipsCatalog(includeAllForAdmin = false): Promise<InternshipOpportunity[]> {
  const path = 'internships';
  try {
    const q = includeAllForAdmin
      ? query(collection(db, 'internships'), orderBy('updatedAt', 'desc'), limit(40))
      : query(collection(db, 'internships'), where('visibility', '==', 'public'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as InternshipOpportunity);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveInternshipOpportunity(
  adminUid: string,
  input: Omit<InternshipOpportunity, 'createdBy' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<InternshipOpportunity> {
  const id = isNew ? makeSafeId('intern') : clampString(input.id, 128);
  const path = `internships/${id}`;
  const visibility: OpportunityVisibility = VALID_VISIBILITIES.includes(input.visibility)
    ? input.visibility
    : 'public';
  const validStatuses: InternshipOpportunity['verificationStatus'][] = [
    'Verified Official Portal',
    'Seasonal Cycle — Verify Deadlines',
    'Cycle Closed / Check Next Cohort',
  ];
  const verificationStatus = validStatuses.includes(input.verificationStatus)
    ? input.verificationStatus
    : 'Verified Official Portal';

  const payload: InternshipOpportunity = {
    id,
    title: clampString(input.title, 150) || 'Internship Program',
    organization: clampString(input.organization, 120) || 'Organization',
    location: clampString(input.location, 120) || 'Remote',
    category: clampString(input.category, 80) || 'Software & Cloud',
    verificationStatus,
    officialUrl: normalizeHttpUrl(input.officialUrl, 400, true),
    sourceNote: clampString(input.sourceNote, 500) || 'Official student portal listing.',
    eligibility: clampStringList(input.eligibility, 10, 200),
    requiredSkills: clampStringList(input.requiredSkills, 15, 80),
    applicationGuidance: clampStringList(input.applicationGuidance, 10, 240),
    visibility,
    createdBy: clampString(adminUid, 128),
  };

  try {
    const ref = doc(db, 'internships', id);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: payload.title,
        organization: payload.organization,
        location: payload.location,
        category: payload.category,
        verificationStatus: payload.verificationStatus,
        officialUrl: payload.officialUrl,
        sourceNote: payload.sourceNote,
        eligibility: payload.eligibility,
        requiredSkills: payload.requiredSkills,
        applicationGuidance: payload.applicationGuidance,
        visibility: payload.visibility,
        updatedAt: serverTimestamp(),
      });
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteInternshipOpportunity(internshipId: string): Promise<void> {
  const path = `internships/${internshipId}`;
  try {
    await deleteDoc(doc(db, 'internships', internshipId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listScholarships(includeAllForAdmin = false): Promise<ScholarshipOpportunity[]> {
  const path = 'scholarships';
  try {
    const q = includeAllForAdmin
      ? query(collection(db, 'scholarships'), orderBy('updatedAt', 'desc'), limit(40))
      : query(collection(db, 'scholarships'), where('visibility', '==', 'public'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ScholarshipOpportunity);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveScholarshipOpportunity(
  adminUid: string,
  input: Omit<ScholarshipOpportunity, 'createdBy' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<ScholarshipOpportunity> {
  const id = isNew ? makeSafeId('schol') : clampString(input.id, 128);
  const path = `scholarships/${id}`;
  const visibility: OpportunityVisibility = VALID_VISIBILITIES.includes(input.visibility)
    ? input.visibility
    : 'public';

  const payload: ScholarshipOpportunity = {
    id,
    title: clampString(input.title, 150) || 'Student Scholarship',
    provider: clampString(input.provider, 120) || 'Provider',
    amountSummary: clampString(input.amountSummary, 140) || 'See official award details',
    deadline: clampString(input.deadline, 80) || 'Verify portal dates',
    region: clampString(input.region, 80) || 'Global',
    officialUrl: normalizeHttpUrl(input.officialUrl, 400, true),
    description: clampString(input.description, 1000) || 'Scholarship guidance on official site.',
    eligibility: clampStringList(input.eligibility, 10, 200),
    visibility,
    createdBy: clampString(adminUid, 128),
  };

  try {
    const ref = doc(db, 'scholarships', id);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: payload.title,
        provider: payload.provider,
        amountSummary: payload.amountSummary,
        deadline: payload.deadline,
        region: payload.region,
        officialUrl: payload.officialUrl,
        description: payload.description,
        eligibility: payload.eligibility,
        visibility: payload.visibility,
        updatedAt: serverTimestamp(),
      });
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteScholarshipOpportunity(scholarshipId: string): Promise<void> {
  const path = `scholarships/${scholarshipId}`;
  try {
    await deleteDoc(doc(db, 'scholarships', scholarshipId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Explicit admin-only starter catalog sync (bounded <= 10 items per collection, never auto-triggered on mount)
export async function syncStarterCatalogForAdmin(adminUid: string): Promise<{ created: number }> {
  let created = 0;

  for (const c of OFFICIAL_STARTER_COURSES) {
    const snap = await getDoc(doc(db, 'courses', c.id));
    if (!snap.exists()) {
      await setDoc(doc(db, 'courses', c.id), {
        ...c,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created++;
    }
  }

  for (const h of OFFICIAL_STARTER_HACKATHONS) {
    const snap = await getDoc(doc(db, 'hackathons', h.id));
    if (!snap.exists()) {
      await setDoc(doc(db, 'hackathons', h.id), {
        ...h,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created++;
    }
  }

  for (const s of OFFICIAL_STARTER_SCHOLARSHIPS) {
    const snap = await getDoc(doc(db, 'scholarships', s.id));
    if (!snap.exists()) {
      await setDoc(doc(db, 'scholarships', s.id), {
        ...s,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created++;
    }
  }

  for (const i of VERIFIED_INTERNSHIPS.slice(0, 8)) {
    const safeId = i.id.replace(/[^a-zA-Z0-9_-]/g, '_');
    const snap = await getDoc(doc(db, 'internships', safeId));
    if (!snap.exists()) {
      await setDoc(doc(db, 'internships', safeId), {
        id: safeId,
        title: clampString(i.title, 150),
        organization: clampString(i.organization, 120),
        location: clampString(i.location, 120),
        category: clampString(i.category, 80),
        verificationStatus: i.verificationStatus,
        officialUrl: i.officialUrl,
        sourceNote: clampString(i.sourceNote, 500),
        eligibility: clampStringList(i.eligibility, 10, 200),
        requiredSkills: clampStringList(i.requiredSkills, 15, 80),
        applicationGuidance: clampStringList(i.applicationGuidance, 10, 240),
        visibility: 'public',
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created++;
    }
  }

  return { created };
}

// --- Student Projects (`projects` top-level collection) ---
export async function listStudentProjects(uid: string): Promise<StudentProject[]> {
  const path = 'projects';
  try {
    const [ownSnap, publicSnap] = await Promise.all([
      getDocs(query(collection(db, 'projects'), where('uid', '==', uid), limit(25))),
      getDocs(query(collection(db, 'projects'), where('visibility', '==', 'public'), limit(25))),
    ]);
    const merged = new Map<string, StudentProject>();
    for (const d of ownSnap.docs) merged.set(d.id, d.data() as StudentProject);
    for (const d of publicSnap.docs) merged.set(d.id, d.data() as StudentProject);
    return Array.from(merged.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStudentProject(
  uid: string,
  input: Omit<StudentProject, 'uid' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<StudentProject> {
  const id = isNew ? makeSafeId('proj') : clampString(input.id, 128);
  const path = `projects/${id}`;
  const visibility = input.visibility === 'public' ? 'public' : 'private';

  const payload: StudentProject = {
    id,
    uid: clampString(uid, 128),
    authorName: clampString(input.authorName, 100) || 'Student',
    title: clampString(input.title, 140) || 'Student Project',
    summary: clampString(input.summary, 1000) || 'Project description.',
    category: clampString(input.category, 80) || 'Software Engineering',
    techStack: clampStringList(input.techStack, 15, 50),
    repoUrl: normalizeHttpUrl(input.repoUrl, 300, false),
    demoUrl: normalizeHttpUrl(input.demoUrl, 300, false),
    visibility,
  };

  try {
    const ref = doc(db, 'projects', id);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        authorName: payload.authorName,
        title: payload.title,
        summary: payload.summary,
        category: payload.category,
        techStack: payload.techStack,
        repoUrl: payload.repoUrl,
        demoUrl: payload.demoUrl,
        visibility: payload.visibility,
        updatedAt: serverTimestamp(),
      });
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteStudentProject(projectId: string): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Bookmarks (`bookmarks` top-level collection, strictly owner-isolated) ---
export async function listUserBookmarks(uid: string): Promise<UserBookmark[]> {
  const path = 'bookmarks';
  try {
    const q = query(
      collection(db, 'bookmarks'),
      where('uid', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserBookmark);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function buildBookmarkDocId(uid: string, itemType: BookmarkItemType, itemId: string): string {
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
  const safeItem = itemId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 56);
  return `bm_${safeUid}_${itemType}_${safeItem}`.slice(0, 128);
}

export async function createBookmark(
  uid: string,
  itemType: BookmarkItemType,
  itemId: string,
  title: string,
  subtitle: string,
  url: string,
  status: BookmarkStatus = 'saved'
): Promise<UserBookmark> {
  const id = buildBookmarkDocId(uid, itemType, itemId);
  const path = `bookmarks/${id}`;
  const payload: UserBookmark = {
    id,
    uid: clampString(uid, 128),
    itemType,
    itemId: clampString(itemId.replace(/[^a-zA-Z0-9_-]/g, '_'), 128),
    title: clampString(title, 150) || 'Saved Item',
    subtitle: clampString(subtitle, 140),
    url: normalizeHttpUrl(url, 400, false),
    status,
  };
  try {
    await setDoc(doc(db, 'bookmarks', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBookmarkStatus(bookmarkId: string, status: BookmarkStatus): Promise<void> {
  const path = `bookmarks/${bookmarkId}`;
  try {
    await updateDoc(doc(db, 'bookmarks', bookmarkId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBookmark(bookmarkId: string): Promise<void> {
  const path = `bookmarks/${bookmarkId}`;
  try {
    await deleteDoc(doc(db, 'bookmarks', bookmarkId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Notifications (`notifications` top-level collection) ---
export async function listUserNotifications(uid: string): Promise<UserNotification[]> {
  const path = 'notifications';
  try {
    const q = query(
      collection(db, 'notifications'),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserNotification);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createUserNotification(
  uid: string,
  type: UserNotification['type'],
  title: string,
  message: string,
  actionRoute = ''
): Promise<UserNotification> {
  const id = makeSafeId('notif');
  const path = `notifications/${id}`;
  const payload: UserNotification = {
    id,
    uid: clampString(uid, 128),
    type,
    title: clampString(title, 140) || 'Notification',
    message: clampString(message, 400) || 'Update from Student Hub.',
    actionRoute: clampString(actionRoute, 60),
    read: false,
  };
  try {
    await setDoc(doc(db, 'notifications', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserNotification(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await deleteDoc(doc(db, 'notifications', notificationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Community Posts (`community_posts` top-level collection) ---
export async function listCommunityPosts(uid?: string, isAdmin = false): Promise<CommunityPost[]> {
  const path = 'community_posts';
  try {
    if (isAdmin) {
      const snap = await getDocs(
        query(collection(db, 'community_posts'), orderBy('createdAt', 'desc'), limit(40))
      );
      return snap.docs.map((d) => d.data() as CommunityPost);
    }

    const publicSnap = await getDocs(
      query(
        collection(db, 'community_posts'),
        where('visibility', '==', 'public'),
        limit(40)
      )
    );
    const merged = new Map<string, CommunityPost>();
    for (const d of publicSnap.docs) merged.set(d.id, d.data() as CommunityPost);

    if (uid) {
      const ownSnap = await getDocs(
        query(collection(db, 'community_posts'), where('uid', '==', uid), limit(20))
      );
      for (const d of ownSnap.docs) merged.set(d.id, d.data() as CommunityPost);
    }

    return Array.from(merged.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCommunityPost(
  uid: string,
  input: {
    id?: string;
    authorName: string;
    authorBranch: string;
    category: CommunityCategory;
    title: string;
    content: string;
    tags: string[];
  },
  isNew: boolean
): Promise<CommunityPost> {
  const id = isNew ? makeSafeId('post') : clampString(input.id, 128);
  const path = `community_posts/${id}`;
  const validCategories: CommunityCategory[] = [
    'Career Question',
    'Project Showcase',
    'Study Tips',
    'Interview Prep',
    'Resources',
  ];
  const category: CommunityCategory = validCategories.includes(input.category)
    ? input.category
    : 'Career Question';

  const payload: CommunityPost = {
    id,
    uid: clampString(uid, 128),
    authorName: clampString(input.authorName, 100) || 'Student',
    authorBranch: clampString(input.authorBranch, 100),
    category,
    title: clampString(input.title, 150) || 'Discussion',
    content: clampString(input.content, 2000) || '',
    tags: clampStringList(input.tags, 8, 40),
    visibility: 'public',
  };

  try {
    const ref = doc(db, 'community_posts', id);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        authorName: payload.authorName,
        authorBranch: payload.authorBranch,
        category: payload.category,
        title: payload.title,
        content: payload.content,
        tags: payload.tags,
        updatedAt: serverTimestamp(),
      });
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function moderateCommunityPostVisibility(
  postId: string,
  visibility: 'public' | 'hidden'
): Promise<void> {
  const path = `community_posts/${postId}`;
  try {
    await updateDoc(doc(db, 'community_posts', postId), {
      visibility,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCommunityPost(postId: string): Promise<void> {
  const path = `community_posts/${postId}`;
  try {
    await deleteDoc(doc(db, 'community_posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Recent Activities ---
export async function logStudentActivity(
  uid: string,
  type: StudentActivity['type'],
  title: string,
  detail: string
): Promise<void> {
  const id = makeSafeId('act');
  const path = `users/${uid}/activities/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'activities', id), {
      id,
      uid,
      type,
      title: clampString(title, 140) || 'Activity recorded',
      detail: clampString(detail, 240),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listStudentActivities(uid: string): Promise<StudentActivity[]> {
  const path = `users/${uid}/activities`;
  try {
    const q = query(
      collection(db, 'users', uid, 'activities'),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(12)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as StudentActivity);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Learning Roadmaps ---
export async function listRoadmaps(uid: string): Promise<LearningRoadmap[]> {
  const path = `users/${uid}/roadmaps`;
  try {
    const q = query(
      collection(db, 'users', uid, 'roadmaps'),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(15)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as LearningRoadmap);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createRoadmap(
  uid: string,
  roadmap: Omit<LearningRoadmap, 'id' | 'uid' | 'createdAt' | 'updatedAt'>
): Promise<LearningRoadmap> {
  const id = makeSafeId('rm');
  const path = `users/${uid}/roadmaps/${id}`;
  const stages = roadmap.stages.slice(0, 8);
  const totalTasksCount = Math.max(1, Math.min(100, roadmap.totalTasksCount));
  const completedTasksCount = Math.max(0, Math.min(totalTasksCount, roadmap.completedTasksCount));

  const payload: LearningRoadmap = {
    id,
    uid,
    targetCareer: clampString(roadmap.targetCareer, 120) || 'Software Developer',
    branch: clampString(roadmap.branch, 100),
    currentYear: clampString(roadmap.currentYear, 40),
    summary: clampString(roadmap.summary, 1500) || 'Personalized learning path.',
    stages,
    completedTasksCount,
    totalTasksCount,
  };

  try {
    await setDoc(doc(db, 'users', uid, 'roadmaps', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRoadmapProgress(
  uid: string,
  roadmapId: string,
  stages: LearningRoadmap['stages'],
  completedTasksCount: number
): Promise<void> {
  const path = `users/${uid}/roadmaps/${roadmapId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'roadmaps', roadmapId), {
      stages: stages.slice(0, 8),
      completedTasksCount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRoadmap(uid: string, roadmapId: string): Promise<void> {
  const path = `users/${uid}/roadmaps/${roadmapId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'roadmaps', roadmapId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Skills Assessments ---
export async function listAssessments(uid: string): Promise<SkillAssessment[]> {
  const path = `users/${uid}/assessments`;
  try {
    const q = query(
      collection(db, 'users', uid, 'assessments'),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(15)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SkillAssessment);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAssessment(
  uid: string,
  assessment: Omit<SkillAssessment, 'id' | 'uid' | 'createdAt' | 'updatedAt'>
): Promise<SkillAssessment> {
  const id = makeSafeId('asmt');
  const path = `users/${uid}/assessments/${id}`;
  const payload: SkillAssessment = {
    id,
    uid,
    targetRole: clampString(assessment.targetRole, 120) || 'Software Developer',
    overallLevel: assessment.overallLevel,
    answers: assessment.answers.slice(0, 20),
    strengths: clampStringList(assessment.strengths, 10, 240),
    skillGaps: clampStringList(assessment.skillGaps, 10, 240),
    recommendedTopics: clampStringList(assessment.recommendedTopics, 12, 120),
    improvementPlan: assessment.improvementPlan.slice(0, 8),
    disclaimer: clampString(assessment.disclaimer, 400),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'assessments', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Student Resumes ---
export async function listResumes(uid: string): Promise<StudentResume[]> {
  const path = `users/${uid}/resumes`;
  try {
    const q = query(
      collection(db, 'users', uid, 'resumes'),
      where('uid', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as StudentResume);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveResume(
  uid: string,
  resume: Omit<StudentResume, 'uid' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<StudentResume> {
  const id = isNew ? makeSafeId('res') : resume.id;
  const path = `users/${uid}/resumes/${id}`;
  const payload: StudentResume = {
    id,
    uid,
    title: clampString(resume.title, 120) || 'Student Resume',
    fullName: clampString(resume.fullName, 100) || 'Student',
    email: clampString(resume.email, 150),
    phone: clampString(resume.phone, 40),
    location: clampString(resume.location, 100),
    linkedin: clampString(resume.linkedin, 200),
    github: clampString(resume.github, 200),
    summary: clampString(resume.summary, 1500),
    education: resume.education.slice(0, 5),
    skills: clampStringList(resume.skills, 40, 60),
    projects: resume.projects.slice(0, 10),
    internships: resume.internships.slice(0, 10),
  };

  try {
    const ref = doc(db, 'users', uid, 'resumes', id);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: payload.title,
        fullName: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        location: payload.location,
        linkedin: payload.linkedin,
        github: payload.github,
        summary: payload.summary,
        education: payload.education,
        skills: payload.skills,
        projects: payload.projects,
        internships: payload.internships,
        updatedAt: serverTimestamp(),
      });
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

// --- AI Mentor Chat Threads ---
export async function listMentorChats(uid: string): Promise<MentorChatThread[]> {
  const path = `users/${uid}/mentorChats`;
  try {
    const q = query(
      collection(db, 'users', uid, 'mentorChats'),
      where('uid', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(12)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MentorChatThread);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveMentorChatThread(
  uid: string,
  thread: Omit<MentorChatThread, 'uid' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<MentorChatThread> {
  const id = isNew ? makeSafeId('chat') : thread.id;
  const path = `users/${uid}/mentorChats/${id}`;
  const payload: MentorChatThread = {
    id,
    uid,
    title: clampString(thread.title, 120) || 'Mentor Conversation',
    messages: thread.messages.slice(-60),
  };

  try {
    const ref = doc(db, 'users', uid, 'mentorChats', id);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: payload.title,
        messages: payload.messages,
        updatedAt: serverTimestamp(),
      });
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteMentorChatThread(uid: string, chatId: string): Promise<void> {
  const path = `users/${uid}/mentorChats/${chatId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'mentorChats', chatId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Saved Internships (Subcollection tracker) ---
export async function listSavedInternships(uid: string): Promise<SavedInternship[]> {
  const path = `users/${uid}/savedInternships`;
  try {
    const q = query(
      collection(db, 'users', uid, 'savedInternships'),
      where('uid', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SavedInternship);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveInternshipBookmark(
  uid: string,
  internshipId: string,
  title: string,
  organization: string,
  status: SavedInternship['status'] = 'saved'
): Promise<SavedInternship> {
  const safeId = clampString(internshipId.replace(/[^a-zA-Z0-9_-]/g, '_'), 128);
  const path = `users/${uid}/savedInternships/${safeId}`;
  const payload: SavedInternship = {
    id: safeId,
    uid,
    title: clampString(title, 150),
    organization: clampString(organization, 120),
    status,
  };
  try {
    await setDoc(doc(db, 'users', uid, 'savedInternships', safeId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSavedInternshipStatus(
  uid: string,
  internshipId: string,
  status: SavedInternship['status']
): Promise<void> {
  const path = `users/${uid}/savedInternships/${internshipId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'savedInternships', internshipId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeSavedInternship(uid: string, internshipId: string): Promise<void> {
  const path = `users/${uid}/savedInternships/${internshipId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedInternships', internshipId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
