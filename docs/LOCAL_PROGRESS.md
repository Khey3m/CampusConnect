# CampusConnect local sprint record

## 00 • 17 December 2026

Local Auth, Firestore and audited publication passed (see ARCHITECTURE). Use only generated records. Public data consists of published demo places and announcements. Treat account status, reports, verification and claims as private. Never persist GPS, real evidence or student IDs in fixtures.

| Candidate | Published allowance checked today | Decision |
|---|---|---|
| [Firestore](https://firebase.google.com/docs/firestore/quotas) | 50k reads, 20k writes and 20k deletes per day | Emulators only |
| [Workers](https://developers.cloudflare.com/workers/platform/limits/) | 100k requests/day | Defer runtime and push |
| [Pages](https://developers.cloudflare.com/pages/platform/limits/) | 500 builds/month | Local preview only |
| [Cloudinary](https://cloudinary.com/pricing) | 25 credits monthly, no card advertised | Defer uploads until private retrieval and deletion proven |

No provider signup or billing tests. No tiles requested. Use a synthetic directory list pending map licensing. CMU domain, custodians and privacy approval remain unresolved. No cloud features enabled.

Guest wireframe

    Home             Map             Lost & Found    News          Profile
    Welcome          Search          Access gate     Public feed   Guest
    Find a place ->  Places -> info  Sign in         Detail        Theme
    Latest news      GPS optional

Admin wireframe

    Access check -> locked unless active admin -> review queue -> decision -> audit

## 01 • Local foundation

Android debug build, theme unit tests, Pixel 8 guest home smoke, admin build, role matrix and anonymous screen render passed. Node dependencies are locked. Gradle 9.3.1, AGP 9.1, Hilt, Compose and DataStore are configured. CI remains a disabled template. Lint and cross-device tests belong to hardening.

## 02 • Synthetic accounts

Local registration, sign-in, manual approval, reason, status and deactivation implemented. The integration test exercises Vite to Auth and the Node API. Rejection, resubmission, conflicting decisions, student restrictions, suspended accounts and deletion-request denial verified at service level. Android stores the identity only in memory. No real identity documents, Google sign-in, provider linking, real email delivery, university-domain decisions or final erasure. Reset uses the emulator console. Manual review is simulated.

## 03 • Directory

18 fictional places, including six buildings. A flattened demoPlaces collection keeps public synthetic test data separate from the planned production schema. Offline Room snapshots, search and local pagination, foreground one-shot location, a MapLibre point layer and draft editing implemented. Only existing fixtures can be edited. Tests cover mixed prefixes and parent visibility. Production data, remote basemap, full authoring and benchmarking remain deferred.

## 04–05 • Listings and recovery

Text submissions, edits, moderation, private details separation, filters, claims, participant chat, message reports, competing acceptance and two-party confirmation are implemented locally. No photo uploads. Messages are refreshed on demand. History shows the latest 50 messages. A reported message is visible to reviewers. General chat browsing is denied. Supervised post-acceptance dispute cancellation remains pending.

## 06–07 • News and administration

Organization requests, officer assignment and revocation, announcements, local inbox and outbox, queues, user status, reports and audit views are implemented. Counts refresh on demand. Local announcement fan-out is capped at 50 active accounts. Push, deep links, production allowlist controls and real quota monitoring remain deferred.

## 08–09 • Validation and handoff

See artifacts/TESTS.txt in the ZIP. The APK is debug-signed. Only the guest and map flows were smoke-tested on device during development. The remaining UI flows need interactive acceptance testing. No production signing, live deployment, pilot, backup recovery validation, or university endorsement. The local flat directory schema and emulator-only tokens are unsuitable for real records. No production security certification. The roadmap is the full target, and partial tasks remain open.

For a future CMU pilot, request written authorization and data custodians first. Validate the domain and building register, agree on retention, review private media and moderator procedures, and complete the release checklist before recruiting volunteers.
