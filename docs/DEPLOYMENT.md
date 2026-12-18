# Deployment and operations

**Status** — GitHub hosts the local demo source and prerelease. Production hosting and real user access remain disabled. See [local setup](../START-HERE.md). No payment card or paid plan may be used.

## 1. Local development prerequisites

Use Windows/Linux/macOS workstation with Android Studio, compatible Android SDK/JDK, Git, Node.js/npm and Firebase Emulator Suite prerequisites. Choose versions compatible with Gradle and dependency locks during foundation. Use physical Android device or emulator; Android 8.0 minimum is provisional. Enable USB debugging only for development.

Proposed commands after the source repository exists (these are templates, not commands that work against this documentation ZIP):
```bash
# In repo root, after initializing firebase configuration:
firebase emulators:start --project demo-campusconnect --only auth,firestore
# In admin-web, after package.json and lockfile exist:
npm ci
npm run dev
npm run test
npm run build
# In android, after Gradle wrapper exists:
./gradlew test
./gradlew assembleDebug
# Windows PowerShell equivalent: .\gradlew.bat test assembleDebug
```
Use localhost web/emulator addresses appropriate to each client (Android emulator commonly uses 10.0.2.2); verify actual ports and SDK configuration. Block local test writes to production. Seed fixtures using a guarded demo script.

## 2. Environment matrix

| Setting | Local | Development | Approved pilot |
|---|---|---|---|
| Firebase | demo emulator | separate no-card project if approved | separate no-card project |
| Media | fake provider / local synthetic images | approved provider test namespace | isolated validated namespace |
| Backend | local mock/runtime | candidate preview | candidate approved host |
| Data | synthetic | synthetic | authorized minimal real data |
| Secrets | local ignored env, mock creds | platform secret store | least privilege secret store |
| Map | synthetic or licensed bundled dataset | validated sample | approved campus data |
| Release | debug APK | alpha | signed APK |

Public web config (.env.example placeholders): VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_APP_ID, VITE_API_BASE_URL. Treat client configuration as public; never place privileged credentials in any VITE_* value. Android uses environment-specific Firebase config and build config API base URL; ignore real signing keys and local properties/secrets. Restrict config and service usage appropriately.

Backend secrets (names illustrative): FIREBASE_PROJECT_ID, FIREBASE_SERVICE_ACCOUNT_EMAIL, FIREBASE_PRIVATE_KEY, MEDIA_API_SECRET, MEDIA_API_KEY if required, ALLOWED_ORIGINS; provider-specific config and notification credentials. Do not commit actual values or log them. Ensure compatible server runtime and least privilege. Establish safe admin provisioning using a trusted local/operator process, not a public registration parameter.

## 3. Zero-cost infrastructure gate

| Service | Target | Conditions before enabling |
|---|---|---|
| Firebase Auth | ₱0 | Validate no-card free signup and chosen provider quotas |
| Firestore | ₱0 | Verify free plan, limits, permitted operations and monitoring |
| FCM | ₱0 | Validate trusted send path without billing-enabled functions |
| Cloudinary candidate | ₱0 | Verify no card and signed uploads, protected media and deletion; do not use public URLs for ID evidence |
| Cloudflare Workers candidate | ₱0 | Runtime, crypto, REST/token integration, quotas, no automatic paid upgrade |
| Cloudflare Pages candidate | ₱0 | Free hosting and SPA route behavior |
| Maps | ₱0 | Authorized data/tiles, attribution, usage policy |
| GitHub Releases/Actions | ₱0 | Check current free eligibility, artifact/CI limits |

No verified current quotas or prices are claimed. Links to official starting points are in [architecture](ARCHITECTURE.md). Mandatory rule: if credit card, paid plan, overage charging, insecure media or incompatible runtime is required, STOP and revise architecture. Do not enable Firebase billing or store credentials in clients as workaround. Use local synthetic fixtures, text-only listing fallback, directory list and persistent notifications until safe solution exists. No real identity collection while evidence gate fails.

Record provider, date checked, documentation, eligibility, actual observed no-card test, quota enforcement, operator and fallback. Estimate reads per screen/session, message writes, image sizes and storage lifetimes; choose conservative soft limits and hard feature flags. On quota warning pause media/new writes or switch to safe read-only where feasible; do not incur fees.

## 4. Future deployment sequence (not executed)

- [ ] Approve deployment and choose independently verified providers.
- [ ] Create isolated project resources and restricted admin credentials; verify no-card status.
- [ ] Apply tested Firestore Rules and indexes before allowing writes.
- [ ] Deploy trusted backend using secure secrets, restricted CORS and HTTPS; test token checks, transaction, upload, notification and audit.
- [ ] Validate map attribution and source register; seed only permitted data.
- [ ] Build Vite admin and deploy dist to candidate host with SPA routing; example campusconnect-cmu.pages.dev is not reserved.
- [ ] Verify admin sign-in, unauthorized endpoint denial, review workflows and monitoring from deployed build.
- [ ] Configure Android auth provider signing fingerprints and environment-specific API config as required; test release variant.
- [ ] Pass test gates and authorize real pilot before using student data.

## 5. APK release procedure

1. Freeze tested source and bump versionName/versionCode. Example v1.0.0.
2. Create release keystore using trusted local tooling, protect passphrase and backup outside repository; never upload private key.
3. Configure signing locally or secure CI only after no-cost and secret review.
4. Build signed release using Gradle/Android Studio, install on representative devices and rerun critical smoke tests.
5. Verify signature with Android build tools; calculate checksum:
```bash
sha256sum CampusConnect-CMU-v1.0.0.apk > CampusConnect-CMU-v1.0.0.sha256
```
PowerShell: Get-FileHash .\CampusConnect-CMU-v1.0.0.apk -Algorithm SHA256.
6. Tag release and upload APK/checksum with notes only once owner authorizes publishing. Do not include real records or secrets.
7. Explain download and checksum/installation steps; users may need to permit installation from their chosen source. Keep same signing identity for updates.

No Google Play enrollment or cost. GitHub repository and release status are currently not created.

## 6. Operations and rollback

- Monitor error rate, pending queues, free usage, failed outbox, audit anomalies and data freshness; redact logs.
- Define operator and support contact before pilot, publish independent-project notice and privacy/moderation rules.
- Test no-cost backup/restore for synthetic data and document retention/deletion; no public Git backups of student data.
- Use feature flags to disable uploads, claims, notification sending or real verification independently.
- If backend/admin regression: disable affected operations, restore previous tested build/config, maintain compatible schema, verify rules.
- If APK regression: publish corrected signed version with higher versionCode; notify pilot users. Avoid forcing downgrade.
- For a suspected data incident freeze affected access, rotate secrets, preserve minimum necessary evidence and follow approved response policy.
- Before official adoption review operating ownership, support capacity, privacy, branding and sustainable funding independently.

## 7. Release record template

Version / commit / build date / signed APK checksum / environment / provider gate evidence / test report / data approval / privacy approval / release approver / known limitations / rollback version / incident contact.

- [ ] No secrets or real sensitive fixtures in release or archive.
- [ ] No card, no billing and no unapproved accounts.
- [ ] Critical tests pass and security review complete.
- [ ] Signed developer artifact is verified and reproducible.
- [ ] Publishing explicitly authorized.
