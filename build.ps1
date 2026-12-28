[CmdletBinding()]
param([switch]$QA,[switch]$WebOnly)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$utf8=[System.Text.UTF8Encoding]::new($false)
function Read-Source([string]$Name) {
    return [IO.File]::ReadAllText([IO.Path]::Combine($PSScriptRoot,'src',$Name))
}
$html=Read-Source 'shell.html'
$html=$html.Replace('<link rel="stylesheet" href="night.css">',"<style>"+(Read-Source 'night.css')+"</style>")
$html=[regex]::Replace($html,'<script src="([a-z]+\.js)"></script>',[System.Text.RegularExpressions.MatchEvaluator]{
    param($m)
    return '<script>'+(Read-Source $m.Groups[1].Value)+'</script>'
})
if ($html.Contains('src="') -or $html.Contains('href="')) { throw 'Unbundled dependency' }
[IO.File]::WriteAllText((Join-Path $PSScriptRoot '星夜.html'),$html,$utf8)
if ($WebOnly) { return }
$work=Join-Path $PSScriptRoot 'work'
$sdk=Join-Path $work 'sdk'
$archive=Join-Path $work 'WebView2.zip'
$hash='A570CB0767DB31C525040C4F889AA32CEDBD71FF92D5FC2E0E98B85F9530D44B'
$source='https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4443.33/microsoft.web.webview2.1.0.4443.33.nupkg'
New-Item -ItemType Directory -Path $work -Force | Out-Null
if (!(Test-Path -LiteralPath $archive)) { Invoke-WebRequest -Uri $source -OutFile $archive -UseBasicParsing }
if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne $hash) { throw 'Unexpected WebView2 SDK archive' }
if (!(Test-Path -LiteralPath "$sdk\lib\net462\Microsoft.Web.WebView2.Wpf.dll")) {
    Expand-Archive -LiteralPath $archive -DestinationPath $sdk -Force
}
$net=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
$refs=@('System.dll','System.Drawing.dll','System.Windows.Forms.dll','System.Core.dll','System.Xaml.dll','WPF\WindowsBase.dll','WPF\PresentationCore.dll','WPF\PresentationFramework.dll') | ForEach-Object { "/r:$net\$_" }
$csc=Join-Path $net 'csc.exe'
& $csc /nologo /target:exe /platform:x64 /optimize+ /r:System.Drawing.dll /out:work\IconMaker.exe desktop\Icon.cs
if($LASTEXITCODE -ne 0){ throw 'Icon maker failed to compile' }
& "$work\IconMaker.exe" "$work\Nocturne.ico"
if($LASTEXITCODE -ne 0){throw 'Could not build icon'}
$libraries=@('Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.Wpf.dll') | ForEach-Object {
    "/r:$sdk\lib\net462\$_"; "/resource:$sdk\lib\net462\$_,$_"
}
$extra=@()
if($QA){$extra=@('/define:QA','tests\NativeChecks.cs','tests\DirectChecks.cs'); $out="$work\NightQA.exe"}else{$out=Join-Path $PSScriptRoot '星夜.exe'}
& $csc /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 /win32manifest:desktop\Nocturne.manifest /win32icon:work\Nocturne.ico "/out:$out" $refs $libraries "/resource:$sdk\runtimes\win-x64\native\WebView2Loader.dll,WebView2Loader.dll" "/resource:$sdk\LICENSE.txt,WebView2-LICENSE.txt" "/resource:星夜.html,Nocturne.html" desktop\Nocturne.cs desktop\Direct.cs desktop\ControlChannel.cs $extra
if($LASTEXITCODE -ne 0) { throw 'Desktop build failed' }
Get-Item -LiteralPath $out,(Join-Path $PSScriptRoot '星夜.html') | Select-Object Name,Length
