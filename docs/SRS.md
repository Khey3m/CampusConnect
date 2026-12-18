# Software Requirements Specification (SRS)

**Product:** CampusConnect CMU | **Baseline:** v1.0 | **Language:** English  
Requirement priorities: C = critical MVP, H = high. All requirements represent planned behavior.

## 1. Actors and authorization

| Action | Guest | Unverified | Verified student | Officer | Admin |
|---|:---:|:---:|:---:|:---:|:---:|
| Browse published directory/map/announcements | Y | Y | Y | Y | Y |
| Register/login/reset | Y | Y | Y | Y | Y |
| Manage own account / verification request | N | Y | Y | Y | Y |
| Read published lost/found listings | N | N | Y | Y | Y |
| Submit/edit own item post | N | N | Y | Y | Y* |
| Submit claim / participant chat | N | N | Y | Y | N* |
| Report community content | N | N | Y | Y | Y |
| Apply for officer status | N | N | Y | Y | N |
| Publish organization announcement | N | N | N | Scoped | Y |
| Publish platform announcement | N | N | N | N | Y |
| Moderate posts/reports, restrict user | N | N | N | N | Y |
| Verify students/orgs, assign officers | N | N | N | N | Y |
| Manage directory and audit | N | N | N | N | Y |
| Access web dashboard | N | N | N | N | Y |

*Admin can moderate and review authorized dispute evidence, not impersonate claimants or casually browse private chats. Admin posting was contemplated in the original plan; for separation of duties, any admin-authored lost/found post must go through another administrator's review. Do not grant administrative bypass to self-approve. Suspended/deactivated accounts have no protected community permissions. Officer authority is derived from active organization membership, never a client-supplied role.

## 2. Functional requirements

| ID | Requirement / observable acceptance | Priority |
|---|---|:---:|
| FR-001 | Register with email/password; invalid/duplicate credentials handled without revealing private account state. | C |
| FR-002 | Google Sign-In creates or resumes Firebase identity; cancellation returns safely. Link providers only after proof of account ownership. | C |
| FR-003 | Verify ownership of email and approved domain on trusted server before granting community access. | C |
| FR-004 | Manual student ID verification request supports pending, approved, rejected, resubmission; applicant never self-approves. | C |
| FR-005 | Password reset via authentication provider with neutral confirmation. | H |
| FR-006 | View/edit own permitted profile fields; cannot edit roles/status. | H |
| FR-007 | Browse published buildings; drafts absent from guest results. | C |
| FR-008 | Find published classrooms/offices by normalized name/code/room number. | C |
| FR-009 | Interactive MapLibre map with pan, zoom and selectable markers. | C |
| FR-010 | Show foreground device GPS with permission; denial leaves map usable. | H |
| FR-011 | Show selected building, associated rooms/offices and source-verified details. | H |
| FR-012 | Submit lost-item report with title/category/location/date/description. | C |
| FR-013 | Submit found-item report using same validation and distinct type. | C |
| FR-014 | Attach optional sanitized item photographs via approved upload service. | H |
| FR-015 | Admin approves or rejects pending posts with reason; no unauthorized publication. | C |
| FR-016 | List published items with type/category/date/status filters and cursor pagination. | H |
| FR-017 | Verified non-author submits formal claim/recovery request with protected evidence. | C |
| FR-018 | Claim-linked one-to-one text conversation; only participants can access ordinary messages. | C |
| FR-019 | Post owner reviews and accepts/rejects claim; at most one accepted claim per post. | C |
| FR-020 | Record return confirmation and resolve listing; retries are idempotent. | C |
| FR-021 | Verified student requests organization/officer approval; admin reviews. | H |
| FR-022 | Admin creates orgs or approves applications, assigns/revokes scoped officers. | C |
| FR-023 | Authorized officer publishes only for active assigned organization. | C |
| FR-024 | Admin publishes public platform announcements; no false official attribution. | C |
| FR-025 | Persistent notification inbox and best-effort opt-in FCM push; unread state. | H |
| FR-026 | Submit reports against eligible content/messages/accounts with reason. | C |
| FR-027 | Admin reviews reports, records disposition and limited evidence access. | C |
| FR-028 | Admin suspends/reactivates accounts; protected rights update immediately server-side. | C |
| FR-029 | Web admin manages buildings/rooms/offices/facilities, including publish/archive. | C |
| FR-030 | Trusted administrative mutations generate append-only audit entries. | H |
| FR-031 | User requests account deletion; status and authorized retention/deletion workflow. | H |
| FR-032 | Light/dark/system themes, persisted preference and accessible contrast. | H |

## 3. Business workflows

### Registration and verification
Guest may browse without signing up. Email/password and Google are sign-in methods; student ID is an alternative verification pathway, not a secret credential. After account creation, user is UNVERIFIED. Verified university email must match an approved domain verified by the project administrator; do not guess the CMU domain. Otherwise applicant submits a manual verification request. Admin reviews it; state is PENDING → VERIFIED or REJECTED. Rejected users may resubmit. EXPIRED may require renewal; criteria to be agreed with university. Account ACTIVE/SUSPENDED/DEACTIVATED is separate.

### Campus directory and map
Guest opens map or searches the directory; selected result opens building/room/office detail. A room inherits location from its parent building. Admin enters and validates provenance before publishing. GPS is opt-in, foreground and local to device. Do not publish a classroom point as exact indoor position. Directory works without GPS.

### Lost and found
1. Verified user creates a draft (LOST or FOUND) and optional images. Provide public description without private identifiers.
2. Submit enters PENDING_REVIEW. Admin approves to PUBLISHED or rejects with reason.
3. Another verified user may submit a claim or recovery offer with private evidence. A FOUND listing receives owner claims; a LOST listing receives finder offers.
4. Post owner reviews and uses a dedicated private text conversation. Claims remain private to parties except specifically authorized dispute review.
5. Owner accepts at most one claim (atomic operation); listing enters CLAIM_IN_PROGRESS. If accepted claim is cancelled/rejected before completion, revert to PUBLISHED.
6. Participants arrange safe handover and confirm return. On both confirmations, complete claim and mark RESOLVED. Archive later; disputes go to admin.
7. Editing published title, description, location, category or images returns listing to review; do not allow a material edit while accepted claim is active without admin dispute handling.

Proposed category taxonomy: identification, electronics, academic materials, personal belongings, clothing, keys/accessories, other. Do not publish full ID numbers, wallet contents or sensitive evidence.

### Messaging
One conversation per valid claim. Allow text only; bounded length; participant-scoped reads and writes. Message report includes selected evidence; no blanket admin message access. Closed conversations read-only for eligible participants during approved retention.

### Organizations and announcements
Admin creates organization and assigns officer, or verified student applies and admin approves. Active verified membership is required for publication. Officers can draft, publish, edit, or archive their own organization's authorized posts. Admin can moderate all announcements. Public announcements contain title, body, category, issuer and timestamps; no private student content. Expired items move out of active feed; do not imply official university endorsement. Categories: general, academic, organization, events, advisory, important.

### Notifications, reports and account lifecycle
Notify relevant parties of moderation, verification, claim, message, organization and announcement events. Push is optional and best-effort; inbox persists. Admin reviews reports with disposition, timestamps and actor ID. Deletion requests restrict access and initiate a documented retention-aware workflow.

## 4. Non-functional requirements

| ID | Target |
|---|---|
| NFR-01 | ₱0 mandatory cost; no payment card; provider gates passed before enabling cloud-dependent functionality. |
| NFR-02 | Server-enforced authentication/authorization; explicit deny tests; no embedded secrets. |
| NFR-03 | Protect data by purpose, minimum collection, restricted evidence and locally processed GPS. |
| NFR-04 | Typical first useful screen ≤2 s under recorded representative conditions; paginate and cache. |
| NFR-05 | Android API 26+ provisional; test low API and target API/current devices. Responsive desktop web. |
| NFR-06 | Graceful offline, quota and notification-failure states; no silent lost writes. |
| NFR-07 | Scalable text, screen-reader labels, 48dp Android targets; contrast AA target where applicable. |
| NFR-08 | Modular code, versioned contracts, consistent English errors, CI and developer documentation. |
| NFR-09 | Bounded listeners, indexed queries, rate limits, quota monitoring and user feedback at limits. |
| NFR-10 | Independent branding disclaimer and controlled authorized data sources. |

## 5. Acceptance and exclusions

See [test plan](TEST_PLAN.md) for traceability. v1.0 excludes indoor routing, turn-by-turn walking directions, background GPS, group chat, marketplace, study groups, event management, iOS, integration with student information systems, multiple campuses and paid deployment. Public access refers to the Android app, not a separate public web app.

Any new functionality requires a scope change, cost and security review.

## 6. Open validation gates

- [ ] Confirm official domain and student eligibility/renewal criteria.
- [ ] Confirm secure ID evidence pathway and applicable privacy/authorization review.
- [ ] Confirm actual campus records, coordinates, source terms and branding permission.
- [ ] Validate free provider eligibility, security, quotas and no-card setup.
- [ ] Complete every critical acceptance and security test before pilot.
