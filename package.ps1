[CmdletBinding()]
param(
    [switch]$SourceOnly,
    [string]$ZigPath = 'zig'
)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
Add-Type -AssemblyName System.IO.Compression.FileSystem
$work=New-Item -ItemType Directory -Path '.\work' -Force
$dist=New-Item -ItemType Directory -Path '.\dist' -Force
$job=New-Item -ItemType Directory -Path (Join-Path $work.FullName ('pack-'+[guid]::NewGuid().ToString('N')))
$files=@('.gitattributes','.gitignore','LICENSE','README.md','使用说明.md','build.ps1','package.ps1')
$patterns=[ordered]@{
    src='^(?:[a-z]+\.js|shell\.html|night\.css)$'
    desktop='^(?:[A-Za-z]+\.cs|Nocturne\.manifest|WebView2-LICENSE\.txt)$'
    tests='^(?:[A-Za-z-]+\.(?:cjs|cs)|native\.ps1|package(?:-lock)?\.json)$'
    sdk='^(?:StarryNight\.(?:h|cjs|js)|starry_night\.py|API\.md)$'
    'sdk/native'='^StarryNight\.c$'
    'sdk/examples'='^(?:python_demo\.py|node_demo\.cjs|embed\.html|native\.c|DotNetDemo\.cs)$'
}
foreach($folder in $patterns.Keys){
    foreach($item in Get-ChildItem -LiteralPath $folder -File | Sort-Object Name){
        if($item.Name -match $patterns[$folder]){$files+=($folder+'/'+$item.Name)}
    }
}
function Write-ProjectArchive([string]$Name,[string]$Base,[string[]]$List,[string]$Prefix){
    $file=Join-Path $job.FullName $Name
    $zip=[IO.Compression.ZipFile]::Open($file,[IO.Compression.ZipArchiveMode]::Create)
    try{
        foreach($path in $List){
            $from=Join-Path $Base $path
            if(!(Test-Path -LiteralPath $from -PathType Leaf)){throw "Missing $path"}
            [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
                $zip,$from,($Prefix+$path),[IO.Compression.CompressionLevel]::Optimal)
        }
    }finally{$zip.Dispose()}
    Copy-Item -LiteralPath $file -Destination (Join-Path $dist.FullName $Name) -Force
    Write-Output ("{0}  {1} files" -f $Name,$List.Count)
}
Write-ProjectArchive '星夜-纯源码.zip' $PSScriptRoot $files 'StarryNight/'
if($SourceOnly){return}
& (Join-Path $PSScriptRoot 'build.ps1')
$compiler=(Get-Command -Name $ZigPath -CommandType Application -ErrorAction Stop).Source
$dir=New-Item -ItemType Directory -Path (Join-Path $dist.FullName 'StarryNight') -Force
$examples=New-Item -ItemType Directory -Path (Join-Path $dir.FullName 'examples') -Force
$base=$dir.FullName
$runtime=@('StarryNight.exe','StarryNight.html','StarryNight.dll','StarryNight.lib','LICENSE','WebView2-LICENSE.txt')
Copy-Item -LiteralPath '星夜.exe' -Destination (Join-Path $base 'StarryNight.exe') -Force
Copy-Item -LiteralPath '星夜.html' -Destination (Join-Path $base 'StarryNight.html') -Force
Copy-Item -LiteralPath 'LICENSE','desktop/WebView2-LICENSE.txt' -Destination $base -Force
foreach($p in $files){
    if($p.StartsWith('sdk/') -and !$p.StartsWith('sdk/native/')){
        $to=$p.Substring(4)
        Copy-Item -LiteralPath $p -Destination (Join-Path $base $to) -Force
        $runtime+=$to
    }
}
$previousCache=$env:ZIG_GLOBAL_CACHE_DIR
try{
    if(!$previousCache){$env:ZIG_GLOBAL_CACHE_DIR=Join-Path $work.FullName 'zigcache'}
    & $compiler cc -target x86_64-windows-gnu -shared -std=c11 -O2 -Wall -Wextra -Werror -s sdk/native/StarryNight.c -o dist/StarryNight/StarryNight.dll '-Wl,--out-implib,dist/StarryNight/StarryNight.lib'
    if($LASTEXITCODE){throw 'Could not compile the C ABI'}
}finally{$env:ZIG_GLOBAL_CACHE_DIR=$previousCache}
Write-ProjectArchive '星夜-跨语言组件.zip' $base $runtime 'StarryNight/'
Write-ProjectArchive '星夜-程序与源码.zip' $PSScriptRoot ($files+@('星夜.exe','星夜.html')) ''
