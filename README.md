# CampusConnect CMU

**[Online admin dashboard](https://campusconnect-cmu-demo.vercel.app)** · [Online Android demo](https://github.com/Khey3m/CampusConnect/releases/tag/v0.2.0-online) · [Hosted setup](docs/ONLINE_DEMO.md)

The online demo uses private, assigned test accounts. The instructions and sample passwords below apply only to local emulator mode.

## Local preview with the CMU map

From the repository root, install the web dependencies with `npm.cmd --prefix admin-web ci`, then start `npm.cmd run localhost`. Open [Student preview](http://localhost:5193/app) or [Admin](http://localhost:5193/). The admin account for this preview is `a1@example.invalid` with password `demo-only-a1`. This server uses temporary in-memory data and requires no emulator. The student web preview is separate from the native app and the hosted demo.

Open **Campus map** and search **CISC**, **Library** or **COE**. Tap a building for the full name, source and directions. The map uses a bundled community snapshot by [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). See [map sources and refresh steps](campus-data/SOURCES.md) for coverage and limitations.

## Original local demo

An independent student project for exploring campus, sharing announcements and recovering lost items. The Android app uses Kotlin and Jetpack Compose. The React dashboard and Firebase emulators run on your computer.

**[Download the local demo](https://github.com/Khey3m/CampusConnect/releases/tag/v0.1.0-local)** · [Setup and demo accounts](START-HERE.md) · [Test scope and limitations](docs/LOCAL_PROGRESS.md)

The debug APK supports offline directory and map browsing. Sign-in, moderation, messages and announcements require the local services. Use synthetic records only. This project has no official university affiliation or live student service.
## Read in this order

| Document | Purpose |
|---|---|
| [Project plan](docs/PROJECT_PLAN.md) | Product scope, constraints, objectives, risks, adoption |
| [SRS](docs/SRS.md) | Requirement IDs, roles, workflows, acceptance criteria |
| [Architecture](docs/ARCHITECTURE.md) | System boundaries, stack, repository and feasibility |
| [Database schema](docs/DATABASE_SCHEMA.md) | Firestore entities, fields, indexes, lifecycle |
| [API contracts](docs/API_CONTRACTS.md) | Trusted operations, payloads, errors and concurrency |
| [Design system](docs/DESIGN_SYSTEM.md) | Navigation, screens, visual tokens and accessibility |
| [Security model](docs/SECURITY_MODEL.md) | Permissions, privacy, moderation and threat model |
| [Development roadmap](docs/DEVELOPMENT_ROADMAP.md) | Phases, tasks, milestones and effort |
| [Test plan](docs/TEST_PLAN.md) | Test cases, traceability and release criteria |
| [Deployment](docs/DEPLOYMENT.md) | Local setup, free-tier checks, release and rollback |

## Decision vocabulary

- **Confirmed:** product decisions provided by the project owner.
- **Baseline:** supplementary design decisions from the agreed planning conversation, to be implemented and tested.
- **Candidate:** dependency or implementation approach not yet proven under the no-card constraint.
- **Gate:** required evidence before proceeding; never treat a planned or unchecked task as completed.

## Non-negotiable constraints

1. Strict ₱0 mandatory infrastructure spend; no payment card, paid plan or automatic upgrade.
2. No live cloud accounts or deployments have been created as part of this package.
3. No actual student records, official CMU coordinates, domain or branding are included as verified data.
4. Use synthetic data and local testing until privacy, data sources and university authorization are resolved.
5. Guest access is limited to public directory and published announcements; verified students access community functions.
6. APK distribution through GitHub Releases; no Play Store requirement.
7. Never expose privileged backend credentials in the APK, web bundle or repository.

## Phase 00 local demo

From CampusConnect in PowerShell, with Node 24 and Java 25 on PATH, run

```powershell
npm.cmd ci
npm.cmd test
```

The test starts disposable Auth and Firestore emulators on loopback ports 9099 and 18080. First use needs internet for dependencies and the emulator download. Leave both ports free. The test creates synthetic users and a fictional building at (0, 0), checks publication permissions and audit records, then shuts down. No Firebase sign-in or cloud project is required.

The rules under local/ are deliberately limited to published building reads. Never deploy them. The publishing function is an in-process experiment for one building without dependents. There is no HTTP API, mobile screen or dashboard yet.



## Local development

Read [sprint progress](docs/LOCAL_PROGRESS.md) for the scope of the prototype. The local app uses the package app.campusconnect.demo. Run these from the repository root after the Firebase dependencies above are installed.

```powershell
npm.cmd --prefix admin-web ci
npm.cmd --prefix admin-web test
npm.cmd --prefix admin-web run build
.\android\gradlew.bat -p android testDebugUnitTest assembleDebug
# With a disposable Android emulator running, substitute its actual serial
.\scripts\smoke.ps1 -Device emulator-5582
```

The debug APK is under android/app/build/outputs/apk/debug. Version 0.1.0-local is for testing only. The full local check script also runs Android lint. The CI template is intentionally inactive.

## Interactive demo

Use Node 24, JDK 25 and SDK 36. Run npm.cmd ci and npm.cmd --prefix admin-web ci first. Then open separate PowerShell terminals in CampusConnect.

1. Run `npm.cmd run demo` and wait for the synthetic API on port 8787. Restarting clears demo changes.
2. Run `npm.cmd --prefix admin-web run dev` and open the printed loopback URL. Sign in as a1@example.invalid with demo-only-a1.
3. Run `.\android\gradlew.bat -p android assembleDebug`, then with a disposable emulator running use the following commands. Substitute the serial from adb devices.

```powershell
$adb = "$env:ANDROID_HOME/platform-tools/adb.exe"
& $adb -s emulator-5582 reverse tcp:9099 tcp:9099
& $adb -s emulator-5582 reverse tcp:8787 tcp:8787
.\scripts\smoke.ps1 -Device emulator-5582
```

In Profile, sign in with u1@example.invalid and demo-only-u1, then request review. Refresh the web queue, choose a decision and refresh the mobile status. For verified students use s1, s2 or s3 in the same pattern. Only synthetic @example.invalid identities are supported. The local Auth emulator accepts unsigned tokens and provides no production trust boundary.

Map works without servers using the bundled fixtures or the last synced public snapshot. Refresh after changing a place in the dashboard. To run the HTTP integration test, stop the demo and use `npm.cmd run integration`. At the end stop both servers with Ctrl+C and remove the two adb reverse mappings with `reverse --remove tcp:9099` and `reverse --remove tcp:8787` on the same emulator.
