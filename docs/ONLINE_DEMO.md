# Hosted CampusConnect demo

Open [Administration](https://campusconnect-cmu-demo.vercel.app) with the assigned private administrator account. Use the online APK with an assigned test student or officer login. Sessions last one hour. Refresh to retrieve changes. If an update conflicts, refresh before retrying.

The local APK and credentials in START-HERE.md only work with the emulator suite. The online Android package is app.campusconnect.demo.online and can coexist with the local build. Both are debug builds. Use synthetic data only. Do not upload identity documents or use real passwords. The demo has no live registration, password reset, student ID processing, account deletion, image uploads or push notifications.

## Architecture

The Vercel Hobby project campusconnect-cmu-demo serves the Vite client and a same-origin Node function in Singapore. The function reuses the local business logic with a small, private Vercel Blob store in place of Firestore. A single JSON snapshot is limited to 2 MB. The function checks the storage version before overwriting it. This design is for a few testers. It has no production scaling, backups or real-time subscription guarantees. Public endpoints serve fictional directory entries and active announcements. Protected operations require a signed session and check role and status on the server.

The private store is bound only to production. CAMPUS_DEMO_CONFIG is a sensitive server-side environment value with a base64-encoded JSON object containing a random signing key and the SHA-256 digests of high-entropy, randomly generated demo passwords indexed by account ID. Keep the value and login sheet out of Git. Replacing the key invalidates sessions. The fixed test identities use the example.invalid domain.

## Rebuild

Run npm ci and npm --prefix admin-web ci. Link the existing Vercel project before staging. Run node hosted/stage.mjs, then vercel deploy .hosted --prod from the repository root. Only the staging directory belongs in the upload. Deployments are manual. For Android use android\\gradlew.bat -p android -PonlineDemo=true testDebugUnitTest assembleDebug lintDebug in PowerShell. Omit the property for emulator mode.

For rollback, promote the last verified deployment from this project and check compatibility with stored records. To suspend the demo, disable the project before disconnecting storage. Keep all test accounts private.
