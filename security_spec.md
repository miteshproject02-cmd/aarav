# AURELIA ESTES — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is denied (`allow read, write: if false`).
2. **PII Isolation**: `/users/{userId}` contains email and phone PII and is strictly readable only by the owning UID or a verified Admin. Public agent displays use `/agents/{agentId}` with explicit business placeholder contact fields.
3. **No Self-Assigned Roles**: On `/users/{userId}` creation, `role` MUST be `'buyer'` (unless the caller is already an Admin). Standard users cannot modify `role`, `uid`, or `createdAt` on update.
4. **Verified Identity**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
5. **Immutable Ownership & Timestamps**: `createdAt`, `uid`, `userId`, and `ownerUid` cannot be changed after creation; `createdAt == request.time` on create and `updatedAt == request.time` on update.
6. **Agent/Admin Listing Authority**: Only Admins or active Agents (verified via `/agents/{uid}` or `/users/{uid}.role == 'agent'`) may create/edit/delete properties; Agents may only modify properties where `ownerUid == request.auth.uid`.
7. **Enquiry Isolation & Terminal Locking**: Enquiries are readable only by the submitting user, assigned agent, or Admin. Once an enquiry reaches `'Closed'`, non-admins cannot reopen or alter it.
8. **Seller Submission Isolation**: Seller submissions start in `'Pending Review'` and can only be moderated (Approved/Listed/Declined) by an Admin.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Admin Escalation**: Buyer creates `/users/{uid}` with `role: "admin"`.
2. **Role Tampering Update**: Buyer updates `/users/{uid}` adding `role: "agent"` in affected keys.
3. **Cross-User PII Scrape**: Authenticated user B attempts `get` or `list` on `/users/{userA}`.
4. **Shadow Field Injection**: User creates `/properties/{id}` with extra ghost field `isVerified: true`.
5. **Unverified Admin Email Spoof**: Caller with `email == "miteshproject02@gmail.com"` and `email_verified == false` attempts admin write to `/siteContent/settings`.
6. **ID Poisoning**: Attacker writes to `/properties/../../evil?id=123` or 200-char ID.
7. **Array Flooding (Denial of Wallet)**: User updates `/users/{uid}` with 100 items in `favorites`.
8. **Agent Cross-Ownership Tamper**: Agent A updates `/properties/{propOwnedByB}`.
9. **Enquiry Identity Spoofing**: User A creates `/enquiries/{id}` with `userId: "userB"`.
10. **Enquiry Terminal State Override**: Agent tries to update an enquiry whose `status == "Closed"`.
11. **Seller Submission Self-Approval**: Owner creates `/sellerSubmissions/{id}` with `status: "Approved"`.
12. **Client-Forged Timestamp**: User creates `/enquiries/{id}` with a backdated `createdAt` instead of `serverTimestamp()`.
