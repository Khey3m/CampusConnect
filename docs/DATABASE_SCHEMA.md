# Firestore database schema

**Status:** design contract; validate against emulator and indexes before release. Identifiers are opaque random IDs unless noted. Times are server timestamps in UTC; display in Asia/Manila. Optional fields use ?; enums are uppercase. Client-provided timestamps are not authoritative. All documents include createdAt/updatedAt where applicable.

## 1. Collection inventory and fields

| Path | Fields (type) | Access summary |
|---|---|---|
| users/{uid} | uid:string, displayName:string, email:string, photoUrl?:string, role:STUDENT/ADMIN, verificationStatus:enum, accountStatus:enum, verifiedAt?:timestamp, createdAt, updatedAt | Self/admin; protected role/status server only |
| userPublicProfiles/{uid} | displayName:string, photoUrl?:string | Verified community only, minimal identity; no email/ID |
| verificationRequests/{id} | userId:string, method:EMAIL/MANUAL_ID, status:enum, evidenceRef?:string, studentNumberRef?:string, submittedAt, reviewedBy?:uid, reviewedAt?, applicantReason?:string | Owner and authorized admin; evidence separately restricted |
| buildings/{id} | name:string, code:string, description:string, category:string, location:GeoPoint, imageUrl?:string, source:string, lastVerifiedAt:timestamp, isPublished:boolean, searchName:string | Public when published; admin writes |
| rooms/{id} | buildingId:string, roomNumber:string, floor:number, name?:string, description?:string, searchName:string, isPublished:boolean, source:string, lastVerifiedAt | Public when published and parent published; admin writes |
| offices/{id} | buildingId:string, roomId?:string, name:string, department:string, contactEmail?:string, officeHours?:string, searchName:string, isPublished:boolean, source:string, lastVerifiedAt | Public official contact only; admin writes |
| facilities/{id} | name:string, category:string, location:GeoPoint, description:string, source:string, lastVerifiedAt, isPublished:boolean | Optional directory subcategory; admin managed |
| organizations/{id} | name:string, description:string, status:PENDING/VERIFIED/REVOKED, logoUrl?:string, verifiedBy?:uid, verifiedAt? | Public-safe organization info when verified |
| organizationMemberships/{orgId_uid} | organizationId:string, userId:string, role:OFFICER, status:ACTIVE/REVOKED, assignedBy:uid, assignedAt | Member/admin reads; backend writes |
| organizationApplications/{id} | applicantId:string, proposedOrgName:string, existingOrgId?:string, reason:string, evidenceRef?:string, status:PENDING/APPROVED/REJECTED, reviewedBy?, reviewedAt? | Applicant and admin only |
| announcements/{id} | authorId:string, organizationId?:string, title:string, content:string, category:enum, priority:NORMAL/IMPORTANT, imageUrl?:string, status:DRAFT/PUBLISHED/ARCHIVED/REMOVED, publishedAt?, expiresAt?, searchTitle:string, visibility:PUBLIC | Public only published, unexpired; scoped officer/admin mutation |
| lostFoundPosts/{id} | authorId:string, type:LOST/FOUND, title:string, description:string, category:enum, buildingId?:string, locationLabel:string, imageUrls:array string, incidentDate:timestamp, status:enum, acceptedClaimId?:string, searchTitle:string, publishedAt?, resolvedAt?, moderationReason?:string | Published community feed; own drafts/review; admins |
| postPrivateDetails/{postId} | authorId:string, identifyingDetails:string, recoveryInstructions?:string | Author; explicitly authorized dispute review |
| claims/{id} | postId:string, claimantId:string, postAuthorId:string, ownershipEvidence:string, status:enum, ownerConfirmedAt?, claimantConfirmedAt?, createdAt, updatedAt | Only parties + case-bound admin |
| conversations/{claimId} | claimId:string, participantIds:array uid (exactly two), lastMessageAt:timestamp, status:OPEN/CLOSED, createdAt | Participants only, trusted metadata writes |
| conversations/{claimId}/messages/{id} | senderId:string, content:string, type:TEXT, createdAt:timestamp, clientMessageId:string | Participants only; sender must equal auth UID |
| conversations/{claimId}/readStates/{uid} | lastReadAt:timestamp, lastReadMessageId?:string | Own participant state |
| reports/{id} | reporterId:string, targetType:POST/ANNOUNCEMENT/MESSAGE/USER/CLAIM, targetId:string, conversationId?:string, reason:enum, description?:string, status:OPEN/IN_REVIEW/RESOLVED/DISMISSED, reviewedBy?, reviewedAt?, disposition?:string | Reporter gets own status; admin reviews case |
| moderationActions/{id} | reportId?:string, targetType:string, targetId:string, actorId:uid, action:string, reason:string, createdAt | Trusted writes; admin read |
| auditLogs/{id} | actorId:uid, action:string, resourcePath:string, requestId:string, result:string, createdAt | Append-only trusted writes; admin read |
| userNotifications/{uid}/items/{id} | type:string, title:string, body:string, targetType:string, targetId:string, readAt?:timestamp, createdAt | Owner reads/marks read; trusted creates |
| userDevices/{uid}/tokens/{id} | token:string, platform:ANDROID, updatedAt, enabled:boolean | Owner registers/removes; trusted send |
| appConfig/{id} | allowedDomains:array string (protected), featureFlags:map, limits:map, version:string | Separate public and private config docs |
| uploadRecords/{id} | ownerId:string, purpose:ITEM/PROFILE/ANNOUNCEMENT/VERIFICATION, providerRef:string, state:INIT/READY/DELETED, expiresAt? | Trusted transitions; limited owner read |
| notificationOutbox/{id} | eventId:string, recipientId:string, type:string, targetId:string, state:PENDING/SENT/FAILED, attempts:number, nextAttemptAt? | Trusted backend only |
| deletionRequests/{uid} | requestedAt, status:PENDING/IN_PROGRESS/COMPLETE, completedAt? | Owner reads own request; trusted writes |
| operationReceipts/{id} | actorId:string, keyHash:string, operation:string, resultRef:string, createdAt | Backend only; bounded retention |

Supporting collections extend the prior plan to separate private/public fields and support reliable operations. Officer role is derived from active membership rather than storing a global officer privilege. User verification states: UNVERIFIED/PENDING/VERIFIED/REJECTED/EXPIRED; account states: ACTIVE/SUSPENDED/DEACTIVATED.

Use separate admin-only evidence records or secure storage references; never put ID photographs, student number, or a raw private URL in community-readable documents. Public moderation reasons should be separated from private case notes if sensitive.

## 2. Relationships

```mermaid
erDiagram
  USER ||--o{ VERIFICATION_REQUEST : applies
  USER ||--o{ MEMBERSHIP : holds
  ORGANIZATION ||--o{ MEMBERSHIP : includes
  ORGANIZATION ||--o{ ANNOUNCEMENT : publishes
  BUILDING ||--o{ ROOM : contains
  BUILDING ||--o{ OFFICE : contains
  USER ||--o{ POST : creates
  POST ||--o{ CLAIM : receives
  CLAIM ||--o| CONVERSATION : links
  CONVERSATION ||--o{ MESSAGE : contains
  USER ||--o{ REPORT : submits
  USER ||--o{ NOTIFICATION : receives
```

## 3. State transitions and invariants

| Entity | Allowed transitions |
|---|---|
| Post | DRAFT → PENDING_REVIEW → PUBLISHED or REJECTED; REJECTED → DRAFT; PUBLISHED → CLAIM_IN_PROGRESS → RESOLVED → ARCHIVED; cancelled active claim returns post to PUBLISHED; admin REMOVED; material edits re-review |
| Claim | PENDING → UNDER_REVIEW → ACCEPTED or REJECTED; PENDING/UNDER_REVIEW → CANCELLED; ACCEPTED → COMPLETED or supervised cancellation |
| Conversation | OPEN → CLOSED on rejection/cancellation/completion; CLOSED read-only |
| Verification | UNVERIFIED → PENDING → VERIFIED/REJECTED; REJECTED/EXPIRED → PENDING; VERIFIED → EXPIRED |
| Account | ACTIVE ↔ SUSPENDED; authorized deletion → DEACTIVATED |
| Membership | ACTIVE → REVOKED; reinstatement through admin |
| Announcement | DRAFT → PUBLISHED → ARCHIVED/REMOVED, expiration removes active visibility |

- A post cannot have more than one accepted claim. Transaction reads post and claim, checks state and author, sets acceptedClaimId, changes statuses and records notifications.
- Claim claimant differs from post author; referenced post exists and is eligible; create one claim per user per post unless prior claim has been closed and policy permits retry.
- One conversation ID per claim; exactly the two participants, immutable; never allow client membership edits.
- Resolve only when both handover confirmations exist (or auditable admin dispute decision).
- Parent directory records must be published before children; on archive, atomically or through controlled batch unpublish dependents before parent is hidden.
- Do not rely on Firestore field-level redaction; separate docs by audience.
- Restrict field lengths/array sizes; proposed max title 120, description 2,000, message 1,000 chars, 3 item images. Validate and refine in Phase 00.

## 4. Query and index plan

Add matching composite indexes in firestore.indexes.json; test indexes and rule-compatible queries in emulator using representative data. Equality filters precede range/order fields in index design; exact definitions depend on implemented queries.

| Use | Filters and ordering |
|---|---|
| Public buildings | isPublished == true, category optional, searchName prefix, order searchName |
| Rooms/offices | isPublished == true, buildingId, roomNumber/searchName order |
| Announcement feed | status PUBLISHED, visibility PUBLIC, active expiry condition or scheduled state; order publishedAt desc |
| Community listings | status in PUBLISHED/CLAIM_IN_PROGRESS, type/category optional, order publishedAt desc |
| Own posts | authorId == UID, updatedAt desc |
| Claims received/sent | postAuthorId or claimantId, status optional, createdAt desc |
| Chat list | participantIds array-contains UID, lastMessageAt desc |
| Review queues | status, createdAt asc |
| Membership lookup | deterministic orgId_uid, active membership |
| Inbox | user subcollection, createdAt desc |

For nullable expiry, use a consistent active-feed field or non-null sortable sentinel and rule tests; do not filter expired data only on client. Prefix search uses normalized lowercased text, not arbitrary full text. Run bounded queries per entity and merge in UI with clear source labels. Page default 20, max 50 proposed; cursor on stable order plus doc ID. Attach listeners only to visible chat/inbox as needed. Avoid unbounded collection scans and counters.

## 5. Seed and cleanup

- [ ] Synthetic admin, verified/unverified/suspended students, officer with active and revoked memberships.
- [ ] Fictitious building/rooms/offices and geometry explicitly labeled demo.
- [ ] Pending/published/rejected/resolved posts, competing claims, conversations, reports.
- [ ] Published and draft announcements, expired samples.
- [ ] Seed script idempotent; guards against production host.
- [ ] Define cascading deletion and retention tasks, including subcollections, uploads and tokens; archive/anonymize as appropriate.
- [ ] Test backup/export method within zero-cost limits; avoid storing personal records in Git.
