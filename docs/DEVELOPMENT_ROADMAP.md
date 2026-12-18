# Development roadmap

**Planning estimate:** 26 weeks, 390–520 focused hours, one developer at 15–20 h/week. No fixed deadline. Parallelize only where dependencies allow. Every phase ends with demonstrable acceptance and tests; not a commitment to an elapsed date.

| Phase | Weeks | Effort | Milestone |
|---|---|---|---|
| 00 | 1–2 | 30–40 h | Feasibility decision |
| 01 | 3–4 | 30–40 h | v0.1.0-alpha |
| 02 | 5–7 | 45–60 h | v0.2.0-alpha |
| 03 | 8–11 | 60–80 h | v0.3.0-alpha |
| 04 | 12–14 | 45–60 h | v0.4.0-alpha |
| 05 | 15–17 | 45–60 h | v0.5.0-alpha |
| 06 | 18–19 | 30–40 h | v0.6.0-alpha |
| 07 | 20–22 | 45–60 h | Dashboard integrated |
| 08 | 23–25 | 45–60 h | v0.9.0-beta |
| 09 | 26 | 15–20 h | v1.0.0 candidate |

The admin approval and CRUD slices are built as needed alongside each mobile module, not left entirely until Phase 07.

## Phase 00 — research and feasibility

- [ ] Verify current no-card eligibility and quotas for each provider; document official source/date in ADR.
- [x] Prototype emulator authentication/rules and a protected privileged operation.
- [ ] Validate external backend runtime, token verification, transactions, secret handling and FCM.
- [ ] Validate signed uploads and actual restricted private evidence delivery/deletion.
- [ ] Evaluate permitted tiles or bundled map geometry, attribution and fallback.
- [ ] Verify CMU email domain and identify campus data custodians; prepare synthetic fixtures now.
- [ ] Create key navigation wireframes and privacy/data classification.
- [ ] If candidate fails, choose safe alternative or defer feature. Never use billing or public evidence workaround.

**Gate:** feasibility record and local demo; all cloud-dependent features blocked until their respective gate passes.

## Phase 01 — foundation (FR-032; NFR-08)

- [x] Initialize local Git monorepo and README; add ignore rules, security policy and versioning.
- [x] Create Kotlin/Compose Android app and React/TS/Tailwind/Vite web app.
- [x] Pin compatible SDK/dependency versions and install local tools.
- [x] Establish package structure, Hilt, theme, DataStore, navigation and UI state patterns.
- [x] Configure Firebase Emulator Suite, test harness and synthetic seeds.
- [x] Build basic web admin shell with deny-by-default guards.
- [x] Add CI workflows for builds, lint, tests and secrets (activate only in approved free environment).
- [x] Demonstrate guest home, navigation and system theme.

**Gate:** reproducible builds, unit and smoke tests pass; no cloud account needed.

## Phase 02 — auth and verification (FR-001–006, 031)

- [ ] Implement email registration/password login/reset and Google sign-in.
- [ ] Handle provider linking and cancellation; separate roles, status and profile.
- [ ] Implement approved-domain check and manual request UI with demo evidence only.
- [x] Build admin review and audit slice; notifications status visible.
- [x] Enforce active/verified checks and restricted student fields.
- [ ] Implement deletion request and cache/session clearing; test deny matrix.

**Gate:** guests, unverified, verified, suspended, officers and admin behave as defined; real verification blocked until privacy gate.

## Phase 03 — directory and map (FR-007–011, 029)

- [x] Define building/room/office schema, source register and synthetic GeoJSON.
- [ ] Collect authorized campus data; validate duplicates, coordinates and source dates.
- [x] Build directory list, details, combined prefix search and filters.
- [ ] MapLibre markers, selected building, pan/zoom, attribution and list fallback.
- [ ] Foreground GPS permission, accuracy indicator and denial handling.
- [ ] Implement admin draft/publish/archive directory tools and dependency validation.
- [ ] Add Room public cache and pagination; benchmark typical screen load.

**Gate:** guest completes find-building and classroom tasks without login or GPS; no false campus data.

## Phase 04 — moderated lost and found (FR-012–016)

- [x] Define category/status enum and post form validation.
- [ ] Implement feed, filters, detail, my posts and form preview.
- [ ] Integrate safe image upload only after provider gate; support no-photo demo.
- [x] Submit post for admin review, publish/reject with reason and re-review edits.
- [x] Separate private identifying details; protect draft and community visibility.
- [ ] Test review queue, ownership, abuse controls and quota failure.

**Gate:** verified student submits; only admin publishes; guest/unverified cannot read protected feed.

## Phase 05 — claims and messaging (FR-017–020, 026)

- [x] Build formal claim/recovery request and evidence visibility.
- [x] Implement deterministic conversation per claim and participant-only text messaging.
- [x] Add atomic acceptance, competing-claim tests, cancellation and two-party return confirmation.
- [ ] Add inbox/unread indicators, bounded message history, close state.
- [ ] Implement message-specific reporting and safe handover guidance.
- [x] Verify unauthorized reads and status changes denied.

**Gate:** full recovery loop demonstrated; no double acceptance, admin blanket chat access or self-claim.

## Phase 06 — organizations and announcements (FR-021–025)

- [ ] Build organization application and admin-create flows.
- [x] Implement scoped officer memberships and revoke behavior.
- [ ] Build public feed, draft editor, publish/archive and expiry.
- [ ] Build persistent notifications + outbox; implement push only after FCM/backend gate.
- [ ] Link authorized deep links; test disabled/invalid push tokens.
- [x] Verify public-safe data and cross-org publication denial.

**Gate:** officer publishes to assigned org only; guest sees active public announcements.

## Phase 07 — admin integration (FR-027–030)

- [ ] Complete accessible dashboard, pending counts, review queues and paginated user list.
- [ ] Integrate all prior management slices and case-specific dispute handling.
- [ ] Implement report dispositions, account restriction/reactivation and audit viewer.
- [ ] Add protected app config/allowed-domain management.
- [x] Verify server-side authorization independent of UI.
- [ ] Add operational status/quota information; no fabricated metrics.

**Gate:** admin can run demo end to end without direct database console edits.

## Phase 08 — hardening and validation

- [ ] Run unit, integration, UI, E2E and emulator security tests.
- [ ] Test race conditions, idempotency, network loss, quota, expired sessions, revoked membership and GPS denial.
- [ ] Test accessibility, themes, small displays, Android API 26 provisional compatibility.
- [ ] Review dependency security, secret scan, privacy retention/deletion and evidence controls.
- [ ] Verify backup/restore and recovery procedures on synthetic data.
- [ ] Conduct authorized pilot only after privacy/approval gate; collect feedback; correct high-priority issues.

**Gate:** critical tests 100% pass, no unresolved critical security issues and no payment card required.

## Phase 09 — release and documentation

- [ ] Prepare signed release APK, checksum and versioned release notes.
- [ ] Document configuration, rollback, user guide, known limitations and incident contact.
- [x] Update architecture decisions and test evidence.
- [ ] Publish APK/release only when owner authorizes and deployment gates pass.
- [ ] Prepare university adoption proposal independent of actual deployment.

## Workflow and definition of done

Use issues with requirement ID, acceptance criteria, dependency, test cases and gate. Proposed branches: main, develop, feature/*, fix/*, refactor/*, docs/*, release/*. Use small reviews and descriptive conventional commits, e.g. feat(map): add foreground location.

A task is done only after implementation, tests, error/empty/loading treatment, permissions, documentation and code review. No checkbox is pre-completed. In solo development, do a separate self-review. Review weekly actual effort, blockers and scope; prioritize security before new features.



