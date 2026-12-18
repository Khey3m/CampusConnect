# Test plan and acceptance matrix

**Status:** test specifications only. All cases are NOT RUN. No application or evidence of passing tests exists yet.

## 1. Strategy

| Level | Tools | Coverage |
|---|---|---|
| Android unit | JUnit, MockK, coroutine test helpers | Use cases, validators, view state, mapping |
| Web unit/component | Vitest, React Testing Library | Routes, tables, forms, accessible states |
| Backend | Runtime-compatible unit/integration tests; Bruno | Auth, validation, transactions, idempotency, error and quota handling |
| Database | Firebase Emulator Suite/rules unit tests | Explicit get/list/create/update/delete allow/deny |
| Android UI | Compose UI Test, emulator/device | Auth, navigation, theme, forms, location and error states |
| End-to-end | Local synthetic accounts | Role-specific workflows across clients |
| Nonfunctional | Profilers, repeatable task timings, accessibility review | Performance, reliability, privacy and quota |
| UAT | Authorized pilot task scripts | Task completion and user feedback |

Fixture identities: guest (no login), U1 unverified, S1/S2/S3 verified students, S4 suspended, O1 active officer of Org A, O2 revoked officer, A1 admin, A2 second admin. Create fictitious building B1, room R1, unpublished building B2, posts in each state, conflicting claims C1/C2, public/draft/expired announcements and private conversations. Never use actual student data for testing.

## 2. Functional and security suite

| Case | Req | Steps | Expected |
|---|---|---|---|
| T01 | FR-001,005 | Register valid test email; invalid input; request reset | Valid account; validation; neutral reset result |
| T02 | FR-002 | Sign in via Google test setup; cancel; attempt link without ownership | Valid identity; cancellation safe; unauthorized linking denied |
| T03 | FR-003 | Compare verified allowed-domain identity and unverified/wrong domain | Only approved verified identity can pass |
| T04 | FR-004 | U1 submits synthetic evidence; attempt self-approval; A1 rejects then approves resubmission | Pending/status visible; self-approval denied; authorized transition only |
| T05 | FR-006 | Edit own display name then try role/status/email injection | Allowed fields saved; protected ones denied |
| T06 | FR-007,008 | Guest searches B1, R1 and office; request B2/draft child | Published results; drafts hidden |
| T07 | FR-009,011 | Pan/zoom/select marker | Correct building detail and association |
| T08 | FR-010 | Grant, deny, revoke location; check traffic | Position when allowed; map fallback; no tracking upload |
| T09 | FR-012,013 | S1 submits valid lost and found; invalid location/title | Pending; invalid input rejected |
| T10 | FR-014 | Upload supported photo; spoof type; oversize; expired signature; unrelated receipt | Only valid authorized image accepted; sensitive metadata stripped |
| T11 | FR-015 | Guest/U1/S1 attempt approve; A1 approves/rejects | Unauthorized denied; audit and notification |
| T12 | FR-016 | Filter/paginate; edit published post | Stable bounded results; material edits re-review |
| T13 | FR-017 | S2 claims S1 listing; S1 self-claims; S3 reads C1 evidence | Valid claim created; self-claim and unrelated evidence denied |
| T14 | FR-018 | Parties exchange text; unrelated user/admin direct read; sender spoof | Only parties read/send; forged sender and blanket admin access denied |
| T15 | FR-019 | S1 accepts C1 and C2 in parallel | Exactly one accepted; conflict returned, state consistent |
| T16 | FR-020 | Confirm handover as S1 then S2; retry | First remains open; both resolve; retry no duplication |
| T17 | FR-019,020 | Cancel accepted claim through case workflow | Listing reopens safely and chat closes |
| T18 | FR-021,022 | S2 applies; A1 approves; A1 creates org/assigns officer | Membership scoped; no self-grant |
| T19 | FR-023 | O1 publishes for Org A then Org B; revoke and retry | Only active assigned org allowed |
| T20 | FR-024 | A1 publishes; guest loads feed, draft/expired lookup | Active public content only |
| T21 | FR-025 | Trigger notification, disable push, simulate FCM fail | Persistent inbox remains; no private payload; retry deduplicated |
| T22 | FR-026,027 | S2 reports message; A1 reviews that case and resolves | Case evidence only; disposition/audit; no unrelated access |
| T23 | FR-028 | Suspend S1 mid-session; stale token attempts write/read | Protected operation denied; local state/cache cleared appropriately |
| T24 | FR-029 | A1 creates/publishes room; archive parent; reject orphan | Consistent parent/child visibility and audit |
| T25 | FR-030 | Attempt audit create/modify/delete via client; inspect admin event | Client denied; trusted action audit exists |
| T26 | FR-031 | Reauthenticate and request deletion; attempt protected write | Deletion record and access restriction; cleanup workflow tested |
| T27 | FR-032 | Toggle light/dark/system and relaunch | Theme persists; system mode follows OS |
| T28 | NFR-02 | Forged bearer, expired token, wrong issuer/audience; cross-user queries | All unauthorized cases denied |
| T29 | NFR-03 | Request ID evidence via public URL or unauthorized user; purge | No exposure; approved deletion confirmed |
| T30 | NFR-06 | Turn off network during submit; retry after recovery | User informed; no duplicate mutations |
| T31 | NFR-09 | Simulate read/upload/provider quota and repeated sends | Bounded usage; graceful limits; no paid fallback |
| T32 | NFR-04,05 | Measure cold/warm screens on representative API/device/network | Record timing; compare ≤2 s target; document variance |
| T33 | NFR-07 | Large font, contrast, screen reader, keyboard navigation | No clipping; labels/focus; controls usable |
| T34 | NFR-01 | Review provider plans/signup/test quota without card | Evidence for no-card eligibility, no surprise charges |
| T35 | NFR-10 | Inspect published data/provenance and disclaimer | Verified sources/attribution; independent identity clear |
| T36 | NFR-08 | Fresh checkout builds and tests with documented tools | Repeatable setup, no secrets required for synthetic local tests |

For each test record build/version, environment, fixture, steps, expected, actual, PASS/FAIL/BLOCKED, evidence and defect ID. Run security tests for both SDK queries and trusted API. Test error paths with stale clients and concurrent requests.

## 3. Additional rule matrix

Pair all actors with public records, drafts, posts, claims, conversations, memberships, profiles, reports, devices, audit and config. Attempt direct get, list, create, update, delete, batch writes, invalid fields and forged IDs. Mandatory negatives:
- Guest accesses protected feed, users list or evidence.
- Unverified/suspended user writes posts/claims/messages.
- Student modifies role, status, author, acceptedClaimId or audit.
- Officer publishes for another organization or after revocation.
- Non-participant reads by known conversation ID or query.
- User marks another user's notifications read or registers a token against another UID.
- Client approves content or edits membership.
- Backend accepts unsigned/expired/invalid token, invalid state, reused idempotency key with different payload.

## 4. Pilot UAT (only with authorization)

Ask participants to find a classroom, locate building, create a lost/found submission, follow claim/return, locate announcement and report a sample issue. Record completion, time, confusion and optional feedback; no real identity/evidence in demo. Admin evaluates queues, publication and moderation. Proposed target ≥80% task completion and 30–50 pilot participants if feasible; not a sampling commitment or measured result.

## 5. Release gate

- [ ] 100% critical acceptance cases passed; regression tests re-run.
- [ ] Zero known unresolved critical security defects; high-risk defects reviewed and release blocked where unsafe.
- [ ] No-card feasibility documented; quota and failure paths tested.
- [ ] Privacy and university authorization gates satisfied for actual students.
- [ ] APK signature/checksum and admin build checked; backup/restore and rollback validated.
- [ ] Test report includes blocked cases, limitations and reproducible evidence.
