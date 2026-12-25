# SPARK Labs Firestore Security Specification

## Data Invariants
1. **Default Deny**: All unmatched paths are explicitly denied (`allow read, write: if false`).
2. **Public CMS Write Lock**: `/site_content/{docId}` is publicly readable (`docId == 'public'`), but ONLY verified admins can create, update, or delete site content.
3. **PII Isolation**: `/users/{userId}` contains email and account metadata and can ONLY be read by the document owner (`request.auth.uid == userId`) or a verified admin.
4. **No Self-Assigned Admin**: Users creating their own `/users/{userId}` profile may only set `role` to `student`, `parent`, or `mentor`, and `status` to `active` or `pending` — never `admin`, and may never mutate `role` or `status` on update.
5. **Owner Scoping & Query Enforcement**: Every `allow list` rule on `/sessions`, `/service_hours`, `/enrollments`, and `/questions` strictly evaluates `resource.data.ownerId == request.auth.uid || isAdmin()`.
6. **Terminal State Locking**: Once a mentoring session reaches `status == 'completed'` or `'cancelled'`, non-admin users cannot mutate it.
7. **Temporal & Field Immutability**: `createdAt` must equal `request.time` on create and stay immutable on update; `ownerId` and `uid` are immutable after create.
8. **Boundary & ID Hardening**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (<= 128 chars) on single-doc operations, and every string has explicit `.size()` bounds.

## The "Dirty Dozen" Adversarial Payloads
1. **Self-Assigned Admin Role**: `POST /users/u1` with `{ role: "admin" }` -> MUST FAIL.
2. **Shadow Field Injection**: `PUT /users/u1` with `{ name: "Maya", isSuperAdmin: true }` -> MUST FAIL (`hasOnly`).
3. **Cross-User PII Read**: User `u2` reads `/users/u1` -> MUST FAIL.
4. **Unverified Admin Email Spoof**: Token has `email: "arohang6@gmail.com"` with `email_verified: false` -> MUST FAIL.
5. **Public CMS Defacement**: Regular user writes `/site_content/public` -> MUST FAIL.
6. **ID Poisoning**: Creating `/sessions/bad$id!!/with/overflow` (>128 chars or special chars) -> MUST FAIL (`isValidId`).
7. **Spoofed OwnerId**: User `u1` creates `/sessions/s1` with `ownerId: "u2"` -> MUST FAIL.
8. **Backdated Timestamp**: Creating `/enrollments/e1` with client-supplied `createdAt != request.time` -> MUST FAIL.
9. **Terminal State Re-Open**: Non-admin updates a `completed` session back to `scheduled` -> MUST FAIL.
10. **Service Hours Self-Verification**: Non-admin creates `/service_hours/h1` with `status: "verified"` -> MUST FAIL.
11. **Oversized Payload (DoW)**: Creating `/questions/q1` with `question` length 5,000 chars (>1200) -> MUST FAIL.
12. **Blanket Analytics Scraping**: Non-admin lists `/analytics_events` -> MUST FAIL.
