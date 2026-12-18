$ErrorActionPreference = 'Stop'
function Invoke-CheckedCommand($program, [string[]]$arguments) {
    & $program @arguments
    if ($LASTEXITCODE -ne 0) { throw "$program failed" }
}
Push-Location "$PSScriptRoot/.."
try {
    Invoke-CheckedCommand npm.cmd @('test')
    Invoke-CheckedCommand npm.cmd @('run','integration')
    Invoke-CheckedCommand npm.cmd @('--prefix','admin-web','test')
    Invoke-CheckedCommand npm.cmd @('--prefix','admin-web','run','build')
    Invoke-CheckedCommand .\android\gradlew.bat @('-p','android','testDebugUnitTest','assembleDebug','lintDebug')
} finally { Pop-Location }
