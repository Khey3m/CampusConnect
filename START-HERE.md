# CampusConnect • Local demo • December 17, 2026

Download CampusConnect-Local-Demo.zip from [GitHub Releases](https://github.com/Khey3m/CampusConnect/releases/tag/v0.1.0-local). A Git clone or automatic source archive excludes binary artifacts. For a source build, follow README.md instead. Extract the whole demo folder to a short path, e.g. C:\Projects\CampusConnect. The debug APK is in artifacts. It opens offline for directory and map browsing. For the rest of the app use a disposable Android emulator and the included local services.

## Quick start in PowerShell

Install Node 24, Java 25, Android Studio with SDK 36 and platform tools. Set ANDROID_HOME. Use this directory as the working directory.

```powershell
npm.cmd ci
npm.cmd --prefix admin-web ci
npm.cmd run preview
```

Leave that terminal running. Open http://127.0.0.1:5193 in a browser. The bundled admin-web/dist is build output. The preview command serves the development client with its required local API proxy. In another terminal, start an Android virtual device from Android Studio and run the following with one emulator connected.

```powershell
$adb = "$env:ANDROID_HOME/platform-tools/adb.exe"
& $adb -e reverse tcp:9099 tcp:9099
& $adb -e reverse tcp:8787 tcp:8787
& $adb -e install -r artifacts/CampusConnect-debug.apk
& $adb -e shell am start -n app.campusconnect.demo/.MainActivity
```

Use synthetic data only. No Firebase login, cloud project or card required. First install downloads dependencies. Keep ports 9099, 18080, 8787 and 5193 available.

| Account | Email | Local demo password |
|---|---|---|
| Admin | a1@example.invalid | demo-only-a1 |
| Applicant | u1@example.invalid | demo-only-u1 |
| Student | s1@example.invalid | demo-only-s1 |
| Second student | s2@example.invalid | demo-only-s2 |
| Club officer | o1@example.invalid | demo-only-o1 |

## Walkthrough

1. Open Map, search for 101 and select its parent building. All points are invented.
2. In Profile, sign in as the applicant and request review. On the web, sign in as admin, refresh verification, enter a reason and approve. Refresh Profile.
3. As s1, submit a fictional item in Lost → Report. In Listings, load submissions and publish. As s2, open Feed and request recovery. Switch accounts in Profile. Use Lost → Inbox to message, accept and confirm return from each account. Refresh to see changes.
4. Use News → Clubs as o1 to select the demo club, draft and publish. Guests can read Public. The dashboard also supports account and report review, directory publishing and audit history.

Stop preview with Ctrl+C. Remove emulator mappings with adb -e reverse --remove tcp:9099 and adb -e reverse --remove tcp:8787. Restarting the suite resets the synthetic database. Refresh Map to update cached places. For a clean rollback, use a fresh disposable emulator and the original extracted package.

See docs/LOCAL_PROGRESS.md and artifacts/TESTS.txt for coverage and gaps. Run scripts/check.ps1 with preview stopped to retest. For local issues contact the project owner privately. This package is a development snapshot, not approved for university use.
