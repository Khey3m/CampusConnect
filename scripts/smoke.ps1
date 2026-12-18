param([Parameter(Mandatory)][ValidatePattern('^emulator-[0-9]+$')][string]$Device)
$ErrorActionPreference='Stop'
$adb=Join-Path $env:ANDROID_HOME 'platform-tools/adb.exe'
$apk=Join-Path $PSScriptRoot '../android/app/build/outputs/apk/debug/app-debug.apk'
$package='app.campusconnect.demo'
if ((& $adb -s $Device shell getprop sys.boot_completed).Trim() -ne '1') { throw 'Wait for boot' }
& $adb -s $Device install -r $apk
if ($LASTEXITCODE) { throw 'Install failed' }
& $adb -s $Device shell am start -W -S -n "$package/.MainActivity"
for ($i=0; $i -lt 8; $i++) {
    Start-Sleep -Seconds 2
    $tree=& $adb -s $Device exec-out uiautomator dump /dev/tty
    if ($tree -match 'Welcome, guest' -and $tree -match 'Find a place') {
        Write-Output 'PASS guest home'
        return
    }
}
throw 'Guest home not visible'
