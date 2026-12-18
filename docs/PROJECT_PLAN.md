# CampusConnect CMU — project plan

**Baseline:** v1.0 | **Status:** agreed requirements; pre-implementation  
**Owner:** independent student developer/project team (team size not specified).  
**Institution:** Central Mindanao University (CMU), single campus.  
**Audience:** public visitors, students, verified organization officers, administrators.

## 1. Purpose and objectives

The project serves three confirmed purposes: portfolio and skill development, an academic project, and potential real-world university deployment after approval. It brings campus information and student services together in a mobile-first platform, with centralized web administration.

Objectives:
- Improve discovery of campus buildings, classrooms and offices through searchable records and an interactive map.
- Reduce friction in reporting, recovering and returning lost items through a moderated, ownership-aware process.
- Give authorized student organizations and administrators a structured announcement channel.
- Protect private student information and provide transparent moderation.
- Build practical expertise in Kotlin, Compose, Firebase, geolocation, push notifications, community moderation and web development.

These are intended benefits, not evidence of measured outcomes.

## 2. Scope baseline

| Area | Confirmed v1.0 scope | Excluded/deferred |
|---|---|---|
| Platforms | Native Android; web admin dashboard | iOS, public web community client |
| Access | Guest directory/map and announcements; registered users verify before community access | Unrestricted anonymous community posts |
| Identity | Google and email/password; university email or manual student ID verification | Student ID as a sole login credential |
| Directory | Buildings, classrooms, offices; searchable, source-tracked combined data | Indoor navigation, SIS integration |
| Map | MapLibre; interactive markers; foreground live GPS | Walking routing, continuous tracking |
| Lost and found | Lost/found submissions; item photos; admin approval; formal claims and private verification | Automatic ownership determination |
| Messaging | Claim-associated one-to-one text chats | General messenger, attachments, groups, calls |
| Announcements | Admin and authorized organization officers | Unverified user publishing |
| Organization management | Admin creation/assignment and student applications | Self-granted officer permissions |
| Moderation | Administrators only; reports, restrictions, audit trail | Separate moderator role |
| Notifications | In-app and best-effort push | Guaranteed push delivery |
| Other | Search, profiles, reports; light/dark/system; English | Multilingual UI, marketplace, study groups, event module |
| Infrastructure | Strict no-card zero-cost pilot | Billing-enabled services |
| Distribution | Signed downloadable APK, GitHub Releases | Google Play enrollment |

## 3. Stakeholders and use cases

- **Guest:** discovers buildings, rooms and office locations; reads public announcements without an account.
- **Unverified applicant:** registers, requests verification, sees status, updates own limited account and browses public information.
- **Verified student:** creates a lost/found post, tracks moderation, claims an item, exchanges private messages and reports abuse.
- **Officer:** retains student access and publishes for organizations with an active approved membership.
- **Administrator:** verifies students and organizations, curates campus data, moderates submissions/reports, resolves disputes and records audit actions.

Stakeholders for possible adoption include university administrators, campus data custodians, organization representatives and the designated privacy/security reviewers. Their involvement is not assumed.

## 4. Deliverables and work breakdown

| Deliverable | Completion evidence |
|---|---|
| Technical feasibility prototype | No-card service evidence; secure token verification; emulated data and map rendering; upload/push alternatives |
| Android foundation | Reproducible build, theme, guest navigation, authentication and role-state tests |
| Directory vertical slice | Validated dataset, search, map, GPS denial handling, admin publishing |
| Lost-and-found vertical slice | Validated form, review queue, approved feed, lifecycle tests |
| Claims and messaging | Atomic claim acceptance, participant isolation, safe handover; report workflow |
| Announcements | Organization registration and approval, scoped publishing, public feed |
| Management dashboard | Admin authorization, CRUD, queues, audit, error/empty states |
| Release | Signed APK, checksum, test report, privacy and operational docs |

The documentation package is the planning deliverable; none of the above implementation deliverables is complete yet.

## 5. Assumptions, constraints and decisions

- Project has no fixed deadline; quality takes precedence.
- Estimate assumes one developer at 15–20 hours per week; adapt if team size changes.
- Proposed package name: `com.campusconnect.cmu`; check availability before release.
- Android minimum API 26 (Android 8.0) is provisional; confirm dependency support.
- Data sources will combine OSM, authorized official records and verified campus surveys; no fabricated locations published.
- MapLibre is the selected renderer. Tile hosting/licensing is a separate feasibility gate.
- Cloudinary (images), Workers (trusted backend) and Pages (web) are candidates, not validated providers.
- Use no real ID evidence until the verification process, storage security, retention and permission are approved.
- Green/gold theme is CMU-inspired, not an official brand palette; avoid official insignia without permission.

## 6. Success criteria

| Measure | Proposed target | Evidence |
|---|---|---|
| Critical acceptance tests | 100% passing | Test report |
| Known critical security defects | 0 unresolved | Security review and rule tests |
| Mandatory cost | ₱0, no payment card | Registration and quota verification |
| Representative screen load | ≤2 s typical under defined test conditions | Measured benchmark |
| Authorized pilot | 30–50 participants, if feasible | Consent and participation records |
| Pilot task completion | ≥80% | Task-based usability study |
| Data quality | Every published location source-checked | Directory source register |

Targets are proposed; no performance, cost or user-study outcomes have yet been measured.

## 7. Risks and response

| Risk | Severity | Mitigation / fallback |
|---|---|---|
| No-card service unavailable or quota exhausted | High | Gate provider choice; cap usage; disable affected feature rather than pay |
| Student ID exposure | Critical | Synthetic data first; minimal evidence; private transient storage; no public URL |
| Firebase authorization errors | Critical | Default deny; independent emulator rule tests; backend authorization |
| Inaccurate campus records | High | Sources, date and reviewer; unpublish unconfirmed records |
| Fraudulent claim | High | Private questions, reports, atomic claim selection, safe handover |
| Unwanted messages | High | Claim-scoped conversations, reporting, closure and restrictions |
| Notification outage | Medium | Persistent inbox; retries and deduplication |
| Map terms or outages | High | Authorized tiles or bundled permitted campus geometry; list fallback |
| Unofficial branding confusion | High | Independent disclaimer and approved branding only |
| Scope creep | High | Versioned backlog and release gates |
| Lost release signing key | High | Protected offline backup; documented signing procedure |
| Low adoption | Medium | Controlled feedback pilot, stakeholder review |

## 8. Release evolution

- v1.0: scope baseline above.
- v1.1: events module, bookmarks, improved offline access and notification preferences.
- v2.0: marketplace, study-group discovery, walking directions and richer search.
- v3.0: indoor routing, multiple campuses and authorized institutional integrations.
- Future: iOS and other distribution channels if separately approved and funded.

## 9. Adoption plan

1. Complete local proof of concept using fabricated test accounts and data.
2. Obtain permission to use campus datasets, institutional identifiers and branding.
3. Review privacy obligations, data ownership, support staffing and realistic operating capacity.
4. Propose a limited approved pilot; test and document results.
5. Present a demonstration, risk/cost review, maintenance plan and ownership handover proposal.
6. Seek explicit approval before presenting the app as official or opening enrollment to real students.

**Proposed disclaimer:** CampusConnect CMU is an independent student-developed project intended to improve campus accessibility and community engagement. It is not an official Central Mindanao University application and is not endorsed by the university unless explicitly stated otherwise.

## 10. Change control

- [ ] Record any scope change with rationale, affected requirement IDs, cost/privacy impact and approval.
- [ ] Update SRS, schema, API and tests together when contracts change.
- [ ] Review candidates and gates before committing architectural dependencies.
- [ ] Record actual pilot evidence separately from planned targets.

See [roadmap](DEVELOPMENT_ROADMAP.md) and [deployment](DEPLOYMENT.md) for operational gates.
