# Security Specification — SYNAPSE COACH

## Data Invariants
1. A non-admin user can NEVER create a `/users/{uid}` document with `role == 'admin'` or `status == 'approved'`. Public registration MUST default to `status == 'pending'` and `role in ['student', 'teacher']`.
2. A user can NEVER self-modify `role`, `status`, `approvedBy`, `approvedAt`, or `rejectionReason` on `/users/{uid}` or `/accountRequests/{uid}`.
3. Pending, rejected, suspended, or disabled users (`status != 'approved'`) MUST be denied read/write access to all pedagogical collections (`/students`, `/sessions`, `/objectives`, `/notionStatuses`, `/resources`, `/schoolLogs`, `/scheduledSessions`, `/submissions`).
4. Only the exclusive platform administrator (`isBootstrappedAdmin()`) can access the admin workspace or approve, reject (with optional `rejectionReason`), suspend, disable, or reactivate student and teacher accounts. No secondary user can create or be promoted to an admin account.
5. PII (`email`, `phone`) in `/users/{uid}` and `/accountRequests/{requestId}` is strictly isolated: only the owner (`isOwner`) or `isAdmin()` can read it (or approved teachers reading their assigned students' profiles).
6. All `createdAt` and `updatedAt` timestamps are strictly enforced via `request.time`; `createdAt` and `uid` are immutable after creation.
7. Every document ID path variable is validated via `isValidId()` (alphanumeric, `_`, `-`, <= 128 chars).

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Admin Escalation on Create**: Student signs in and sends `POST /users/{uid}` with `{ role: "admin", status: "approved" }`. -> DENIED (`incoming().role in ['student', 'teacher'] && incoming().status == 'pending'`).
2. **Self-Approval Escalation on Update**: Pending student updates `/users/{uid}` with `{ status: "approved" }`. -> DENIED (`incoming().status == existing().status` for non-admin).
3. **Self-Role Escalation on Update**: Approved teacher updates `/users/{uid}` with `{ role: "admin" }`. -> DENIED (`incoming().role == existing().role` for non-admin).
4. **Shadow Field Injection on Create**: Applicant sends `/accountRequests/{uid}` with extra field `{ isVerified: true }` or `{ autoApprove: true }`. -> DENIED (`hasOnly(...)` rejects unknown keys).
5. **Pending Student Accessing Courses/Students**: Pending student (`status == 'pending'`) attempts `get` or `list` on `/students` or `/sessions` or `/resources`. -> DENIED (`isApprovedStudent()` requires `status == 'approved'`).
6. **Rejected Teacher Accessing Workspace**: Rejected teacher (`status == 'rejected'`) attempts `create` on `/sessions/{id}`. -> DENIED (`isApprovedTeacher()` requires `status == 'approved'`).
7. **Suspended User Bypassing Suspension**: Suspended user (`status == 'suspended'`) attempts `create` on `/schoolLogs/{id}`. -> DENIED (`isApprovedStudent()` requires `status == 'approved'`).
8. **Non-Admin Approving Account Request**: Teacher attempts `update` on `/accountRequests/{otherUid}` with `{ status: "approved" }`. -> DENIED (`isAdmin()` required).
9. **Spoofed Admin Email Without Email Verification**: User with unverified email matching primary admin attempts `list` on `/accountRequests`. -> DENIED (`request.auth.token.email_verified == true` required).
10. **PII Scraping via List Query**: Non-admin user calls `list` on `/users` or `/accountRequests` without matching their own UID. -> DENIED (`allow list` evaluates `resource.data.uid == request.auth.uid`).
11. **Path ID Poisoning**: User attempts `create` on `/sessions/abc$invalid#1500chars...`. -> DENIED (`isValidId()` rejects invalid chars and >128 length).
12. **Timestamp Backdating / Immutability Tampering**: User updates `/users/{uid}` modifying `createdAt` or setting `updatedAt` to a past timestamp. -> DENIED (`incoming().createdAt == existing().createdAt && incoming().updatedAt == request.time`).
