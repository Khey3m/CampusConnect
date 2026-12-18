param([Parameter(Mandatory)][ValidatePattern('^emulator-[0-9]+$')][string]$Device)
$ErrorActionPreference='Stop'
$adb=Join-Path $env:ANDROID_HOME 'platform-tools/adb.exe'
function Find-DemoLabel([string]$Label,[switch]$Tap) {
    for($attempt=0;$attempt -lt 4;$attempt++){
        $xml=(& $adb -s $Device exec-out uiautomator dump /dev/tty) -join ''
        if($xml -match '(?s)<hierarchy.*</hierarchy>') {
            $tree=[xml]$Matches[0]
            $node=$tree.SelectSingleNode("//node[contains(@text,'$Label') and @package='app.campusconnect.demo']")
            if($node -and $node.bounds -match '\[(\d+),(\d+)\]\[(\d+),(\d+)\]'){
                if($Tap) {
                    $x=[int](([int]$Matches[1]+[int]$Matches[3])/2)
                    $y=[int](([int]$Matches[2]+[int]$Matches[4])/2)
                    & $adb -s $Device shell input tap $x $y
                }
                Write-Output "PASS $Label"
                return
            }
        }
        Start-Sleep 1
    }
    throw "Missing $Label"
}
Find-DemoLabel 'Find a place' -Tap
Find-DemoLabel 'Show map' -Tap
Find-DemoLabel 'Hide map'
Find-DemoLabel 'MapLibre'
Find-DemoLabel 'Hide map' -Tap
Find-DemoLabel '18 places'
Find-DemoLabel 'Acacia House' -Tap
Find-DemoLabel 'Synthetic fixture'
