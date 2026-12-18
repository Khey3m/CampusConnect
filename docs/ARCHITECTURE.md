# System architecture

## 1. Architectural context

Two user-facing applications share Firebase authentication and Firestore. A trusted backend mediates privileged and transactional operations, signs authorized uploads and sends push notifications. All cloud choices must pass no-card testing. Public directory and announcements are accessible in Android without authentication.

```mermaid
flowchart TD
  A[Android: Kotlin + Compose] --> F[Firebase Auth]
  W[Admin: React + TypeScript] --> F
  A --> D[Firestore SDK + Security Rules]
  W --> D
  A --> B[Trusted backend API]
  W --> B
  B --> F
  B --> D
  B --> I[Protected image service candidate]
  B --> N[FCM]
  N --> A
  A --> M[MapLibre + permitted map data]
  A --> L[Room / DataStore]
```

The backend identity is privileged and may bypass client rules; it must enforce authorization independently. Clients are untrusted. Map sources and user location never require uploading live coordinates to Firestore.

## 2. Technology decisions

| Layer | Baseline / candidate |
|---|---|
| Android | Kotlin, Jetpack Compose, Material 3, Navigation Compose |
| State and business logic | MVVM + Clean Architecture principles, StateFlow, Coroutines |
| Dependency injection | Hilt |
| Local persistence | Room (public directory/cache), DataStore (preferences) |
| Networking / images | Retrofit, OkHttp, Coil |
| Sign-in | Firebase Authentication with Credential Manager integration candidate for Google |
| Database | Cloud Firestore; Security Rules and Emulator Suite |
| Notifications | FCM plus persistent Firestore inbox |
| Maps | MapLibre Native; OSM and campus GeoJSON; Android foreground location services |
| Web | React, TypeScript, Tailwind CSS, Vite, React Router, React Hook Form, Zod |
| Trusted API | TypeScript Cloudflare Workers candidate; Firebase token/JWK validation and authenticated server APIs |
| Media | Cloudinary candidate for ordinary listing imagery; protected verification evidence requires separate proof |
| Hosting | Cloudflare Pages candidate, free subdomain |
| Development | Git/GitHub, GitHub Actions, Figma, Bruno/Postman |
| Tests | JUnit, MockK, Compose UI Test, Vitest, React Testing Library, Firebase rules tests |

No dependency version is pinned yet. Choose mutually compatible versions, lock files and version catalog during Phase 01; target current supported SDKs when building, with provisional minSdk 26.

## 3. Android layering

```mermaid
flowchart LR
  UI[Composable UI] --> VM[ViewModel]
  VM --> U[Use case]
  U --> RI[Repository interface]
  Impl[Repository implementation] -. implements .-> RI
  Impl --> R[Remote data source]
  Impl --> C[Cache data source]
  R --> F[Firestore / API]
  C --> L[Room]
```

- UI emits typed actions; ViewModel owns immutable state (Loading, Content, Empty, Error); transient navigation/snackbar effects are separate.
- Domain houses models, validation and contracts; no Android SDK dependencies for testable logic.
- Data maps DTOs to domain models, handles query pagination, retries and safe cache boundaries.
- Use Hilt bindings at composition root; dispatch IO and cancellation correctly.
- Firestore is authoritative for shared data. Room holds bounded public directory cache, not unrestricted private messages or IDs. Clear user-scoped caches at logout and access changes.
- DataStore persists user theme and non-sensitive preferences; never store passwords.
- Restrict GPS to foreground map session; handle approximate location and no permission.

## 4. Admin web design

React feature folders contain route, components, service, validation and tests. Auth context resolves identity, active status and server-derived admin privilege. Route guards are UX only; API and rules perform real enforcement. Public-safe configuration can be included in build; secrets cannot. Tables use paginated queries, review actions require explicit confirmation/reason, and asynchronous mutations expose loading/error/success states.

## 5. Trusted backend

Verify bearer Firebase ID token issuer, audience, signature, expiry and subject; check current protected user state and resource-specific authority on each privileged action. Reject invalid bodies and unexpected fields. Use Firestore REST/server integration compatible with selected runtime; validate service-account OAuth token generation in feasibility phase, with narrowly scoped privileges. Do not assume a Node Admin SDK works in Workers.

- Claim selection and completion: server-side transactions with retry/conflict handling.
- Moderation and audit: commit action and immutable audit record together.
- Notification outbox: commit durable notification event with mutation; attempt delivery independently, retry boundedly and deduplicate. Use inbox as fallback. Never send private message content in push payload by default.
- Image authorization: ownership-bound, constrained, short-lived signed upload flow; server validates provider receipt. Verification evidence cannot use public delivery URLs.
- API throttles per identity and endpoint; use bounded server-side counters if runtime cannot enforce sufficient limits.
- Log only operational IDs and redacted errors; never raw tokens/evidence/messages.

## 6. Map data flow

1. Import geographic data from permitted OSM extract, authorized university maps and surveyed records.
2. Normalize building codes and GeoJSON coordinates ([longitude, latitude]); store provenance, license/attribution and validation date.
3. Publish checked records and campus geometry; map selects building by stable ID.
4. Display attribution and provide list fallback if tiles unavailable.
5. For a strict free pilot evaluate a small bundled campus dataset with permitted geometry rather than relying on unrestricted public tile usage. No bulk caching against provider terms.

## 7. Repository layout

```text
campusconnect/
├── README.md
├── android/
│   ├── app/
│   ├── core/{common,designsystem,model,database,network,firebase,testing}/
│   ├── domain/{repository,usecase}/
│   ├── data/{repository,datasource,mapper,dto}/
│   ├── feature/{auth,verification,home,directory,map,lostfound,claims,messaging,announcements,organizations,notifications,profile,settings}/
│   └── gradle/libs.versions.toml
├── admin-web/
│   ├── src/{app,assets,components,features,hooks,lib,services,types,utils}/
│   └── .env.example
├── backend/
│   ├── src/{middleware,routes,services,validators,types,utils}/
│   ├── tests/
│   └── wrangler.toml
├── firebase/{firebase.json,firestore.rules,firestore.indexes.json,seed,tests}/
├── campus-data/{buildings.geojson,facilities.geojson,rooms.json,offices.json,SOURCES.md}
├── docs/
├── .github/workflows/
├── .gitignore
├── SECURITY.md
└── LICENSE
```

Brace notation is shorthand for proposed folders. Start with packages in app, extract Gradle modules only when justified. Add CI jobs for Android unit/build, web lint/test/build, backend checks, rules tests and secret scanning. Keep local, development and pilot environments isolated.

## 8. Architecture decision register

| ADR | Decision | Status | Validation |
|---|---|---|---|
| 001 | Android + React web, shared Firestore | Baseline | Local vertical slice |
| 002 | No paid infrastructure / no card | Confirmed | Evidence of free sign-up and usage caps |
| 003 | Cloudinary media and Workers API | Candidate | Signed upload, private evidence, verified Firebase server access |
| 004 | Pages hosting | Candidate | Free subdomain and SPA routing |
| 005 | MapLibre + OSM/campus geometry | Baseline | Attribution, permitted tiles, offline/list fallback |
| 006 | Claim-linked text only | Baseline | Participant isolation and lifecycle |
| 007 | Prefix/indexed search | Baseline | Search semantics, performance/read budget |
| 008 | Android minSdk 26 | Candidate | Dependency/build/device tests |

## 9. Phase 00 feasibility record

Record date, provider account conditions, free quota, enforcement of no charges, test method, observed result, fallback and pass/fail. Check current official documentation when executing these tasks; this package does not verify today's pricing or behavior.

- [ ] Firebase Auth/Firestore/FCM: https://firebase.google.com/docs and https://firebase.google.com/pricing
- [ ] Cloudinary signed upload and restricted delivery: https://cloudinary.com/documentation
- [ ] Workers/Pages limits and runtime support: https://developers.cloudflare.com/
- [ ] MapLibre renderer: https://maplibre.org/ ; OSM attribution and usage: https://www.openstreetmap.org/copyright and https://operations.osmfoundation.org/policies/tiles/
- [ ] Test upload restrictions and private media deletion without payment card.
- [ ] Test server credential handling, Firestore transaction and push notification delivery.
- [ ] Prove read/write budgets with representative demo workload.
- [ ] If no safe free provider exists, use synthetic/no-image local mode and in-app inbox; defer live evidence/push or change candidate through ADR. Never bypass security or enable billing.

### 17 December 2026 — Local Auth and Firestore experiment

PASS with Node 24.14.0, Java 25 and Firebase CLI 16.0.0. Run npm.cmd test from the project root. The synthetic guest could read Demo Hall only while published. A direct admin client write failed. The trusted function rejected a student, suspended admin and missing source. Both successful state changes committed audit records. Port 18080 avoids a local conflict on 8080. A dependency emitted a url.parse deprecation warning.

Scope is local only. See [Auth emulator](https://firebase.google.com/docs/emulator-suite/connect_auth) and [Firestore emulator](https://firebase.google.com/docs/emulator-suite/connect_firestore). Live token validation, provider eligibility, quotas and deployment remain untested. Keep synthetic local mode until cloud gates pass.
