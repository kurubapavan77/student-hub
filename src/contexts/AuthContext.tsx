import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  checkIsAdminUser,
  createUserNotification,
  getStudentProfile,
  logStudentActivity,
  upsertStudentProfile,
} from '../services/firestoreService';
import type { AcademicYear, StudentProfile } from '../types';
import { useTheme } from './ThemeContext';

const PENDING_SIGNUP_KEY = 'student_hub_pending_profile_v1';

interface PendingSignupProfile {
  email: string;
  fullName: string;
  collegeName?: string;
  branch?: string;
  currentYear?: AcademicYear;
}

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: StudentProfile | null;
  profileLoading: boolean;
  isAdmin: boolean;
  needsOnboarding: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    fullName: string,
    email: string,
    password: string,
    academic?: { collegeName?: string; branch?: string; currentYear?: AcademicYear }
  ) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<boolean>;
  logout: () => Promise<void>;
  saveProfile: (updates: Partial<StudentProfile>) => Promise<StudentProfile>;
  reloadProfile: () => Promise<void>;
  getIdToken: () => Promise<string>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function mapAuthErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  const msg = err instanceof Error ? err.message : String(err);

  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not yet enabled in Firebase Console for this project. Enable it under Authentication > Sign-in method, or use Continue with Google right away.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Try signing in or resetting your password.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (code === 'auth/weak-password') {
    return 'Password should be at least 6 characters with a mix of letters and numbers.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a few minutes before trying again.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Google sign-in popup was closed before finishing. Please try again.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  return msg || 'Authentication failed. Please try again.';
}

function readPendingProfile(email: string | null): PendingSignupProfile | null {
  try {
    const raw = localStorage.getItem(PENDING_SIGNUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingSignupProfile;
    if (email && parsed.email?.toLowerCase() === email.toLowerCase()) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const { theme, setTheme } = useTheme();

  const loadUserProfile = useCallback(
    async (firebaseUser: User | null) => {
      if (!firebaseUser) {
        setProfile(null);
        setIsAdmin(false);
        return;
      }
      setProfileLoading(true);
      try {
        const [existing, adminStatus] = await Promise.all([
          getStudentProfile(firebaseUser.uid),
          checkIsAdminUser(firebaseUser.uid, firebaseUser.email, firebaseUser.emailVerified),
        ]);
        setIsAdmin(adminStatus);

        if (existing) {
          setProfile(existing);
          if (existing.themePreference === 'dark' || existing.themePreference === 'light') {
            setTheme(existing.themePreference);
          }
        } else if (firebaseUser.emailVerified && firebaseUser.email) {
          // Initialize Firestore student profile automatically on first verified session
          const pending = readPendingProfile(firebaseUser.email);
          const created = await upsertStudentProfile(
            firebaseUser.uid,
            {
              fullName: pending?.fullName || firebaseUser.displayName || 'Student',
              email: firebaseUser.email,
              collegeName: pending?.collegeName || '',
              branch: pending?.branch || '',
              currentYear: pending?.currentYear || '',
              technicalSkills: [],
              interests: [],
              careerGoal: '',
              experienceLevel: 'Beginner',
              themePreference: theme,
            },
            true
          );
          try {
            localStorage.removeItem(PENDING_SIGNUP_KEY);
          } catch {
            // ignore storage errors
          }
          setProfile(created);
          try {
            await Promise.all([
              logStudentActivity(
                firebaseUser.uid,
                'profile',
                'Student Account Initialized',
                'Profile connected to Cloud Firestore'
              ),
              createUserNotification(
                firebaseUser.uid,
                'welcome',
                'Welcome to Student Hub',
                'Complete your career goal and technical skills in Student Profile to unlock tailored AI roadmaps.',
                'profile'
              ),
            ]);
          } catch {
            // non-blocking initial notification
          }
        } else {
          setProfile(null);
        }
      } catch (err) {
        console.error('Error loading profile:', err);
        setProfile(null);
      } finally {
        setProfileLoading(false);
      }
    },
    [setTheme, theme]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      await loadUserProfile(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadUserProfile]);

  const signInWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    await loadUserProfile(cred.user);
  };

  const signInWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    await loadUserProfile(cred.user);
  };

  const signUpWithEmail = async (
    fullName: string,
    email: string,
    password: string,
    academic?: { collegeName?: string; branch?: string; currentYear?: AcademicYear }
  ) => {
    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();
    try {
      localStorage.setItem(
        PENDING_SIGNUP_KEY,
        JSON.stringify({
          email: trimmedEmail,
          fullName: trimmedName,
          collegeName: academic?.collegeName?.trim() || '',
          branch: academic?.branch?.trim() || '',
          currentYear: academic?.currentYear || '',
        })
      );
    } catch {
      // ignore storage errors
    }

    const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
    if (trimmedName) {
      await updateProfile(cred.user, { displayName: trimmedName });
    }
    try {
      await sendEmailVerification(cred.user);
    } catch (verifyErr) {
      console.warn('Could not send initial verification email:', verifyErr);
    }
    setUser(auth.currentUser);
  };

  const sendPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) throw new Error('No active account found.');
    await sendEmailVerification(auth.currentUser);
  };

  const refreshAuthUser = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const refreshed = auth.currentUser;
    setUser(refreshed ? ({ ...refreshed } as User) : null);
    if (refreshed?.emailVerified) {
      await loadUserProfile(refreshed);
      return true;
    }
    return false;
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
    setUser(null);
    setIsAdmin(false);
  };

  const saveProfile = async (updates: Partial<StudentProfile>): Promise<StudentProfile> => {
    const current = auth.currentUser;
    if (!current) throw new Error('You must be signed in to update your profile.');
    const isCreate = !profile;
    const saved = await upsertStudentProfile(
      current.uid,
      {
        fullName: updates.fullName ?? profile?.fullName ?? current.displayName ?? 'Student',
        email: updates.email ?? profile?.email ?? current.email ?? '',
        collegeName: updates.collegeName ?? profile?.collegeName ?? '',
        branch: updates.branch ?? profile?.branch ?? '',
        currentYear: updates.currentYear ?? profile?.currentYear ?? '',
        technicalSkills: updates.technicalSkills ?? profile?.technicalSkills ?? [],
        interests: updates.interests ?? profile?.interests ?? [],
        careerGoal: updates.careerGoal ?? profile?.careerGoal ?? '',
        experienceLevel: updates.experienceLevel ?? profile?.experienceLevel ?? 'Beginner',
        themePreference: updates.themePreference ?? profile?.themePreference ?? theme,
      },
      isCreate
    );
    setProfile(saved);
    await logStudentActivity(
      current.uid,
      'profile',
      isCreate ? 'Created Student Profile' : 'Updated Student Profile',
      saved.careerGoal ? `Target goal: ${saved.careerGoal}` : 'Academic and skill details saved'
    );
    return saved;
  };

  const reloadProfile = async () => {
    await loadUserProfile(auth.currentUser);
  };

  const getIdToken = async (): Promise<string> => {
    if (!auth.currentUser) throw new Error('Authentication required.');
    return auth.currentUser.getIdToken();
  };

  const needsOnboarding = Boolean(
    user && user.emailVerified && !profileLoading && (!profile || !profile.branch || !profile.careerGoal)
  );

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        profile,
        profileLoading,
        isAdmin,
        needsOnboarding,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        resendVerificationEmail,
        refreshAuthUser,
        logout,
        saveProfile,
        reloadProfile,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
