# Trusted API contracts

**Status:** proposed v1 contracts, not running endpoints. Clients may use Firestore SDK directly for rule-authorized reads, limited profile edits, and participant-scoped operations; privileged transitions use the trusted API. Backend runtime is a candidate until feasibility is established.

## 1. Protocol

- HTTPS JSON; base path /v1. No credentials in query strings.
- Authorization: Bearer <Firebase ID token> for protected endpoints. Verify token and authoritative status on server. Admin routes require active admin privilege; organization routes require active membership.
- Content-Type: application/json. Reject unknown keys, invalid enum/lengths, excessive payloads and disallowed state transitions. Use server-generated IDs and timestamps.
- Idempotency-Key: opaque random client operation ID for mutations; scope to actor + operation and request hash. Return previous result for identical retry, reject mismatched payload. Retain receipts for a bounded window.
- Request-ID for diagnostic correlation; no secrets, sensitive evidence or message bodies in logs.
- Read cursors opaque and bounded; default 20 max 50 suggested.
- Public reads use rule-filtered Firebase queries; never accept an arbitrary database path from the client.

Success:
```json
{"data":{"id":"demo-123","status":"PENDING_REVIEW"},"requestId":"req-demo-1"}
```

Error:
```json
{"error":{"code":"INVALID_STATE","message":"This action is no longer available."},"requestId":"req-demo-2"}
```

| HTTP | Code | Client behavior |
|---|---|---|
| 400 | INVALID_ARGUMENT | Field-level validation |
| 401 | UNAUTHENTICATED | Refresh token once or sign in |
| 403 | FORBIDDEN / NOT_VERIFIED | Explain access restriction; no sensitive details |
| 404 | NOT_FOUND | Neutral missing-resource state |
| 409 | INVALID_STATE / CLAIM_CONFLICT / IDEMPOTENCY_CONFLICT | Refresh state; no blind retries |
| 413 | PAYLOAD_TOO_LARGE | Reduce size |
| 429 | RATE_LIMITED / QUOTA_LIMIT | Respect Retry-After if provided |
| 503 | SERVICE_UNAVAILABLE | Retry with backoff only if safe |
| 500 | INTERNAL | Generic error and request ID |

## 2. Identity and verification

| Method/path | Actor | Body | Result and checks |
|---|---|---|---|
| POST /v1/verification/submit | Active account | method EMAIL or MANUAL_ID; evidenceUploadId? | RequestId/status; email branch uses verified auth identity and approved domain; manual branch requires protected evidence policy |
| POST /v1/admin/verification/review | Admin | requestId, decision APPROVE/REJECT, reason | Updated verification; audit; notification; cannot self-approve |
| POST /v1/account/delete-request | Authenticated account, recent reauth | confirm:true | Deletion request; restrict community access; audit |
| POST /v1/admin/users/suspend | Admin | userId, reason | Suspended state; audit; disallow removing last viable admin |
| POST /v1/admin/users/reactivate | Admin | userId, reason | Active state if eligible; audit |

Email/password and Google flows use Firebase Auth APIs, not a custom password endpoint. Never accept student ID as sole credential. Verification evidence references are protected, not arbitrary URLs.

## 3. Campus and organization administration

| Method/path | Actor | Body | Result |
|---|---|---|---|
| POST /v1/admin/directory/upsert | Admin | entityType, entityId?, typed record fields | Saved draft; validate parent, source and coordinates |
| POST /v1/admin/directory/publish | Admin | entityType, entityId, publish:boolean | Published/unpublished; reject invalid parent or handle dependents; audit |
| POST /v1/organizations/apply | Verified student | proposedOrgName, existingOrgId?, reason, evidenceUploadId? | Pending application |
| POST /v1/admin/organizations/create | Admin | name, description, officerUserId? | Verified org only after evidence; scoped assignment |
| POST /v1/admin/organizations/review | Admin | applicationId, decision, reason | Approve/reject; membership transaction and audit |
| POST /v1/admin/organizations/membership | Admin | organizationId, userId, action ASSIGN/REVOKE, reason | Active/revoked officer; check verification and org state |
| POST /v1/announcements/save | Admin or active officer | announcementId?, organizationId?, title, content, category, priority, expiresAt?, imageUploadId? | Draft or updated authorized record |
| POST /v1/announcements/publish | Admin or active officer | announcementId | Published; membership checked; outbox; audit |
| POST /v1/announcements/archive | Admin or active officer | announcementId, reason | Archived/removed as authorized |

Platform announcements have no organizationId and require admin. Officer cannot change authorship, org, priority reserved for platform (if configured) or status outside authorized endpoints.

## 4. Uploads

| Method/path | Actor | Body | Result |
|---|---|---|---|
| POST /v1/uploads/sign | Active authorized user | purpose ITEM/PROFILE/ANNOUNCEMENT/VERIFICATION, contentType, bytes, resourceId? | uploadId, short-lived provider parameters, expiresAt |
| POST /v1/uploads/complete | Upload owner | uploadId, providerReceipt | READY only after trusted provider validation and purpose checks |
| POST /v1/uploads/delete | Owner/admin under policy | uploadId | Delete or queue cleanup; prevent orphaned references |

Proposed photo cap: JPEG/PNG/WebP, 3 per item, 2 MiB compressed per item image. Validate actual formats/size server-side, strip location metadata, constrain provider naming and expiry. Reject client-selected arbitrary remote URLs. Verification-purpose uploads remain disabled until access, deletion and no-card feasibility proven; ordinary image upload architecture is not automatically suitable for ID evidence.

## 5. Lost-and-found and claims

| Method/path | Actor | Body | Result |
|---|---|---|---|
| POST /v1/posts/save | Verified student/officer | postId?, type, title, description, category, incidentDate, locationLabel, buildingId?, uploadIds[], privateDetails? | Own draft; material edits require re-review |
| POST /v1/posts/submit | Post author | postId | PENDING_REVIEW |
| POST /v1/admin/posts/review | Admin | postId, decision APPROVE/REJECT/REMOVE, reason | Published/rejected/removed, audit and notification |
| POST /v1/claims/create | Verified non-author | postId, ownershipEvidence | PENDING claim, one conversation (deterministic claimId), notification |
| POST /v1/claims/review | Post author | claimId, decision UNDER_REVIEW/REJECT, reason? | Authorized transition, close rejected chat |
| POST /v1/claims/accept | Post author | claimId | Atomic accepted claim + post CLAIM_IN_PROGRESS |
| POST /v1/claims/cancel | Claimant before acceptance; authorized dispute handler after acceptance | claimId, reason | Cancel; reopen listing when active claim ends |
| POST /v1/claims/complete | Either participant | claimId, confirmReturned:true | Record own confirmation; both → COMPLETED + RESOLVED |
| POST /v1/admin/claims/resolve | Admin with report/dispute | claimId, reportId, decision, reason | Auditable dispute decision; no legal ownership certification |

Example:
```json
{"postId":"post-demo-01","ownershipEvidence":"The item has a distinctive mark described privately."}
```

No claim with self as author. Acceptance transaction checks post is PUBLISHED and acceptedClaimId absent, claim belongs to post and is eligible; writes claim + post + durable notification in one consistent operation. Competing claims are prevented from acceptance; other pending claims may be marked rejected after completion. Do not overwrite acceptedClaimId on conflict. Confirm completion repeat safely; client cannot set another participant's confirmation.

## 6. Messaging, reporting and notifications

| Operation | Interface | Conditions |
|---|---|---|
| List conversations/messages | Firestore SDK | ParticipantIds; bounded queries; open/closed policy |
| Send text | POST /v1/messages/send {claimId, clientMessageId, content} | Verified participant, OPEN, ≤1000 chars; write message/server timestamp and outbox |
| Mark read | Rule-scoped readStates or POST /v1/messages/read {claimId,lastReadMessageId} | Only own state, eligible participant |
| Report | POST /v1/reports/submit {targetType,targetId,conversationId?,reason,description?} | Verified user, access to reported resource at submission; selected evidence snapshot restricted |
| Resolve | POST /v1/admin/reports/resolve {reportId,disposition,action?,reason} | Admin case review and audit |
| Register push device | POST /v1/devices/register {token,platform:"ANDROID"} | Authenticated owner; deduplicate; no exposed tokens |
| Unregister device | POST /v1/devices/unregister {tokenId} | Owner only |
| Read inbox | Firestore SDK | Own subcollection; mark only readAt |

Private message access for admins uses case-specific evidence review, not general collection reads. Notifications are generic and link to authorized data; no sensitive evidence in title/body. If FCM fails retain inbox, bounded retry, remove invalid device tokens.

## 7. Implementation checklist

- [ ] Generate typed DTOs/validators from shared contract definitions; use synthetic examples.
- [ ] Integrate Firebase ID token verifier, status/membership checks, deny-by-default route authorization.
- [ ] Add rate limits and idempotency tests.
- [ ] Test transactional claim acceptance and moderation/audit consistency.
- [ ] Test upload restrictions, evidence isolation and deletion.
- [ ] Verify pagination/query authorization and error response consistency.
- [ ] Maintain mock backend and request collection for Bruno/Postman; never commit credentials.
