# Security Specification — Publika

## 1. Data Invariants
1. **Identity Isolation**: `/users/{userId}` holds PII (`email`) and may only be read or written by the authenticated owner (`request.auth.uid == userId`). No `list` queries are permitted on `/users` or `/emailLookup` or `/publicProfiles`.
2. **Master Gate on Teams**: Any access to `/teams/{teamId}/members`, `/teams/{teamId}/contents`, `/teams/{teamId}/contents/{contentId}/comments`, and `/teams/{teamId}/messages` requires proving active membership via `exists(/databases/$(database)/documents/teams/$(teamId)/members/$(request.auth.uid))`.
3. **Role Hierarchy (Ketua Tim vs Staff)**:
   - Only `Ketua Tim` (`role == 'ketua'`) can update team info/icon, remove members, approve content (`status == 'approved'`), request revision (`status == 'revision'`), or publish team content (`status == 'published'`).
   - `Staff` (`role == 'staff'`) can create content (`draft` or `review`), edit their own content (`draft`, `review`, `revision`), and submit for review (`status: 'review'`), but cannot self-approve or publish without `Ketua Tim`.
4. **Invitation-Verified Joins & Friendships**: A user cannot self-add to `/teams/{teamId}/members/{uid}` or `/users/{otherUid}/friends/{uid}` without an invitation sent to their verified email (`request.auth.token.email_verified == true`) that transitions from `pending` to `accepted` atomically (`getAfter`).
5. **Direct Chat Privacy**: Only `participant1` and `participant2` of `/chats/{chatId}` who have an established friend connection can create or read messages in `/chats/{chatId}/messages`.
6. **Terminal State Locking**: Once a content item reaches `published`, non-owner/staff cannot regress its status; only the personal owner or `Ketua Tim` can edit or delete it. Invitations in `accepted` or `declined` state are immutable.
7. **Temporal Integrity**: `createdAt` equals `request.time` on creation and is immutable on update; `updatedAt` equals `request.time` on write.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Write**: Creating `/users/abc` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Authenticated user with `email_verified == false` attempting to create `/teams/team1` -> `PERMISSION_DENIED`.
3. **User Enumeration / PII Scrape**: Listing `/users` or `/emailLookup` as signed-in user -> `PERMISSION_DENIED`.
4. **Ghost Field / Shadow Update**: Updating `/users/uid1` with `{ name: "Test", isAdmin: true }` -> `PERMISSION_DENIED` (`hasOnly` rejection).
5. **ID Poisoning**: Creating `/teams/<200-char-invalid-$#@-id>` -> `PERMISSION_DENIED` (`isValidId` rejection).
6. **Identity Spoofing on Content**: Creating `/teams/t1/contents/c1` with `createdByUid: "otherUser"` -> `PERMISSION_DENIED`.
7. **Self-Promotion to Ketua Tim**: Staff updating `/teams/t1/members/staffUid` with `{ role: "ketua" }` -> `PERMISSION_DENIED`.
8. **Unauthorized Self-Approval**: Staff updating `/teams/t1/contents/c1` to `{ status: "approved" }` -> `PERMISSION_DENIED`.
9. **Unauthorized Team Join**: Non-member writing `/teams/t1/members/attackerUid` without a valid accepted invite -> `PERMISSION_DENIED`.
10. **Friend Spam Without Consent**: Attacker writing `/users/victimUid/friends/attackerUid` without an accepted invitation -> `PERMISSION_DENIED`.
11. **Invitation Hijack / Regress**: Sender attempting to mark their own sent invite `status: "accepted"`, or recipient changing an already `accepted` invite back to `pending` -> `PERMISSION_DENIED`.
12. **Client Timestamp Tampering**: Creating a message in `/teams/t1/messages/m1` with `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
