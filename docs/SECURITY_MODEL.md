# Security, privacy and moderation model

**Status:** engineering baseline, not a security certification or legal advice. Actual Philippine privacy obligations (including applicability of RA 10173) and university approval must be reviewed with appropriate stakeholders before any real student pilot. No real evidence should be collected solely to test this design.

## 1. Trust boundaries

Android, browser, network requests, third-party image URLs and user content are untrusted. Firebase Auth proves identity, but server-authoritative student verification, active account status and membership determine permissions. Admin roles are provisioned by a trusted operator outside ordinary account registration. Enforce privileges in rules and backend independently; never trust UI route guards, request role fields or a client-written verified flag.

## 2. Authorization policy

Default deny. Model rule helpers for signedIn, activeAccount, verifiedStudent, isAdmin, isOwner, activeOfficer(orgId), isConversationParticipant. Admin must be ACTIVE; community actor must be ACTIVE and VERIFIED. For public docs grant reads only published/public and valid expiry/parent status; list queries must prove allowed scope, not depend on rules as post-query filters. Where a rule cannot securely express a query, change data model or serve through authorized backend.

| Resource | Read | Write |
|---|---|---|
| users | Self or admin authorized need | Self allowlisted display fields; server role/status |
| userPublicProfiles | Verified community | Server projection or limited self |
| verification requests | Applicant/status and assigned admin | Applicant submit; backend review |
| protected evidence | Specific authorized reviewer only | Backend controlled and timed deletion |
| published directory/announcements | Public | Admin directory; scoped officer/admin announcements |
| item posts | Verified community published; author drafts; admin moderation | Own edits; backend approval/state |
| claims/private details | Parties as applicable; case-bound admin | Authorized transitions only |
| conversation/messages | Participants; no blanket admin | Verified participant on open chat, immutable sender |
| reports | Own status and case admin | Eligible reporter; backend resolution |
| notifications/devices | Owner | Own read status/token rights; trusted delivery |
| memberships/audit/outbox | Member limited membership, admin audit; outbox server-only | Trusted backend only |

Firestore tests must cover get/list/create/update/delete, cross-user reads, forged ownership changes, status escalation, field injection and prohibited batch writes. Server credentials bypass client rules: tests must independently exercise API checks.

## 3. Threat model

| Threat | Mitigation | Verify |
|---|---|---|
| Account impersonation | Verified provider identity; approved domain or manual process | Wrong-domain, unverified email, linked-account cases |
| Privilege escalation | Protected role/status fields, org membership checks, admin bootstrap | Student role edits and cross-org publishing denied |
| ID leakage | Temporary protected evidence; minimum collection, no public delivery URL | Other user and unauthenticated download denied |
| Fraudulent claim/race | Private proof and transactional one-claim invariant | Parallel acceptance test |
| Chat snooping | Participant-only rules; report-bound admin evidence | Guessed IDs, list, compromised references denied |
| Spam/harassment | Moderation, rate limits, report, suspension | Repeated submissions and suspended sender denied |
| Public XSS/input injection | Escape output, validate plain text/URLs, safe rendering | Malicious HTML treated as text |
| Malicious media | Controlled signed uploads, actual type/size validation, sanitized filenames/EXIF | Spoofed file type and excessive size |
| Secret/token theft | Backend secrets, HTTPS, redacted logs, protected signing key | Bundle and repository scan |
| Location tracking | Foreground permission, local processing only | No coordinate payload in backend logs/requests |
| Quota abuse | Bound queries, rate limit, capped uploads, feature flags | Load/quota simulation |
| Audit tampering | Append-only server audit, restricted access | Client update/delete denied |

## 4. Identity and session controls

- Use Firebase provider sessions; do not store raw passwords. Verify email status server-side before domain approval.
- Manual student ID is an eligibility pathway, not a login method. Confirm approved CMU domain before any auto-verification.
- Force sensitive changes through recent reauthentication where possible; use restricted admin accounts and strong credentials.
- On suspension/deactivation, server-side protected reads/writes check current status; revoke sessions as appropriate. Clear private caches on logout/status loss.
- Never publish student number or verification evidence in profile.
- Restrict public profiles to display name and optional approved photo; private account contact stays separate.

## 5. Data handling and retention

| Data | Purpose | Proposed policy, subject to review |
|---|---|---|
| Name/email | Account and verification | Keep while necessary; deletion workflow |
| Student number/ID evidence | Eligibility | Minimize, restrict, delete evidence within 7 days of final review |
| GPS | Locate self | On-device only; no history |
| Item media/details | Recovery | Avoid full ID images/private identifiers; archive resolved listing after 30 days |
| Private claims/messages | Recovery communication | Closed conversations delete/anonymize after 90 days unless justified case retention |
| Reports | Case moderation | Up to 180 days after resolution |
| Audit logs | Accountability | Up to 365 days |
| Device token | Notifications | Revoke on logout/deletion/invalidity |

These periods are project proposals, not verified legal requirements. Define exact deletion of subcollections, media and backups, exceptions (documented dispute/authorized hold), user request handling, evidence access logs and retention job cadence. No real ID evidence until privacy notice, lawful collection basis, secure storage and disposal are approved. If no safe free solution, use demo verification or an authorized non-document review; defer real enrollment.

## 6. Community moderation and safe recovery

Prohibit harassment, impersonation, fraud, spam, inappropriate imagery, public private information and misleading announcements. Only administrators review lost-and-found submissions and reports. Give rejection reason and resubmission path; remove harmful content and suspend users when appropriate; maintain audit record with actor/time/reason. Provide controlled dispute/appeal path. Moderators should only view reported private content necessary for a case. No blanket private chat browsing.

Arrange handover in a suitable public campus location; avoid sharing unnecessary addresses, personal identification or complete ownership clues. Admin review does not legally certify ownership. Chats are not end-to-end encrypted; communicate this accurately.

## 7. Operational security and release gate

- [ ] Create separate environments and synthetic fixtures.
- [ ] Verify Firebase token validation and trusted service identity; no secrets in clients.
- [ ] Run all rule/API allow/deny tests.
- [ ] Prove private evidence access, expiration, removal and no-card constraints.
- [ ] Verify security-relevant audit writes and admin access boundaries.
- [ ] Check dependency vulnerabilities and rotate any exposed secret.
- [ ] Review data collection notice, deletion requests, incident contact and response.
- [ ] If exposure occurs: disable affected functionality, restrict access, preserve relevant audit evidence, rotate keys, investigate and follow approved notification process.
- [ ] Obtain university/privacy approval before enrolling real students; no launch with unresolved critical vulnerability.
