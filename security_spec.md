# Security Specification — Student Hub Firestore Rules

## 1. Data Invariants
1. A student profile at `/users/{userId}` can only be read, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId`, and `incoming().uid == userId` must never change. Users cannot add `role` or `isAdmin` fields.
2. Every subcollection document under `/users/{userId}/...` (`roadmaps`, `assessments`, `resumes`, `mentorChats`, `savedInternships`, `activities`) belongs strictly to `userId` (`incoming().uid == userId`) and is never readable or writable by other students.
3. `/admins/{adminId}` is read-only for the owning admin document ID (`allow write: if false`). No user can self-escalate into an administrator via Firestore writes.
4. Opportunity collections (`/courses/{courseId}`, `/hackathons/{hackathonId}`, `/internships/{internshipId}`, `/scholarships/{scholarshipId}`) are readable (`get`, `list`) when `visibility == 'public'` (or by verified administrators), and can ONLY be created, updated, or deleted by verified administrators (`isAdmin()`).
5. `/bookmarks/{bookmarkId}` and `/notifications/{notificationId}` are strictly scoped to `uid == request.auth.uid`; students cannot read, list, modify, or delete another student's bookmarks or notifications.
6. `/projects/{projectId}` and `/community_posts/{postId}` isolate author PII (no email fields), allow `get`/`list` when `visibility == 'public'` or authored by the signed-in user or admin, allow verified owners to create and edit their own content without changing ownership, and allow admins to moderate visibility.
7. All IDs (`userId`, `courseId`, `hackathonId`, `internshipId`, `scholarshipId`, `projectId`, `bookmarkId`, `notificationId`, `postId`, etc.) must pass `isValidId()` (`^[a-zA-Z0-9_\-]+$`, 1..128 chars).
8. All timestamps (`createdAt`, `updatedAt`) must strictly equal `request.time` on write, with `createdAt` and ownership (`uid` / `createdBy`) immutable after creation.
9. All string fields enforce bounded `.size()` limits, URLs enforce `https?://`, and all array fields enforce `.size() <= MAX` limits with type checks on element 0 when non-empty.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: Anonymous client attempts `get /users/studentA`.
2. **Cross-Student Profile Read (PII Leak)**: Authenticated `studentB` attempts `get /users/studentA`.
3. **Self-Admin Escalation on Admins Collection**: Verified `studentA` attempts `set /admins/studentA` with `{ uid: "studentA", email: "studentA@college.edu" }`.
4. **Ghost Role Injection on User Profile**: Verified `studentA` attempts `update /users/studentA` adding `role: "admin"` or `isAdmin: true`.
5. **Non-Admin Opportunity Create**: Verified non-admin `studentA` attempts `create /internships/int1` or `/courses/c1` or `/hackathons/h1` or `/scholarships/s1`.
6. **Admin Email Spoof Without Verification**: User with `email: "kurubapavan77@gmail.com"` and `email_verified: false` attempts `create /courses/c1`.
7. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts `create /community_posts/p1` or `/users/studentC`.
8. **Cross-User Bookmark / Notification Access**: Authenticated `studentB` attempts `get /bookmarks/bm1` or `list /notifications` belonging to `studentA`.
9. **Identity Spoofing on Community Post / Project Create**: Verified `studentA` attempts `create /community_posts/p1` with `uid: "studentB"`.
10. **Forged Timestamp or Immutable Owner Tampering**: Verified `studentA` attempts `create /projects/pr1` with client-backdated `createdAt`, or updates `uid`.
11. **Path Variable ID Poisoning**: Verified user attempts `create /bookmarks/bad$id!@#` or 300-char ID.
12. **Oversized String / Unbounded Array / Invalid Enum Poisoning**: Verified user attempts `create /community_posts/p1` with 20,000-char `content`, 50 tags, or `update /bookmarks/bm1` with `status: "invalid_status"`.
