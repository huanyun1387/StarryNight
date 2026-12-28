$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    .\build.ps1 -QA
    $checkDir=New-Item -ItemType Directory -Force -Path '.\work\isolated'
    Copy-Item -LiteralPath '.\work\NightQA.exe' -Destination $checkDir.FullName -Force
    $dir=$checkDir.FullName
    Set-Location -LiteralPath $dir
    Set-Content -LiteralPath .\qa.log -Value 'Nocturne QA'
    Set-Content -LiteralPath .\qa-error.log -Value ''
    $test=Start-Process -FilePath "$dir\NightQA.exe" -WorkingDirectory $dir -WindowStyle Hidden -PassThru
    if(!$test.WaitForExit(76000)) {$test.Kill(); Get-Content -LiteralPath .\qa.log,.\qa-error.log; throw 'Time limit exceeded'}
    Get-Content -LiteralPath .\qa.log,.\qa-error.log
    if ($test.ExitCode -ne 0 -or (Get-Content -LiteralPath .\qa.log -Tail 1) -ne 'OK'){throw 'Frame verification failed'}
} finally {
    Pop-Location
}
