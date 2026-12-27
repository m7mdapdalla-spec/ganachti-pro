
# ============================================================
#  PC One-Click Cleanup  |  تنظيف الجهاز بضغطة واحدة
#  NEVER touches browsers (Chrome/Edge/Firefox/Brave/Opera profiles & caches)
#  المتصفحات مستثناة تماما - لن يتم حذف اي شيء منها
# ============================================================
param([switch]$DryRun, [switch]$NoPause)
$ErrorActionPreference = 'SilentlyContinue'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}
try { chcp 65001 >$null } catch {}
$global:totalFreed = 0

# --- Self elevate (needed for Windows\Temp, Prefetch, WU cache) ---
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin -and -not $DryRun) {
    Write-Host 'Requesting administrator rights...'
    Start-Process powershell -ArgumentList "-ExecutionPolicy Bypass -NoProfile -File `"$PSCommandPath`"" -Verb RunAs
    exit
}

function Get-SizeMB($path){
    if (-not (Test-Path $path)) { return 0 }
    $item = Get-Item $path -Force -ErrorAction SilentlyContinue
    if ($null -eq $item) { return 0 }
    if (-not $item.PSIsContainer) { return [math]::Round($item.Length/1MB, 2) }
    $sum = (Get-ChildItem $path -Recurse -Force -File -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
    if ($null -eq $sum) { return 0 }
    return [math]::Round($sum/1MB, 2)
}

function Clear-Path($path, $label){
    if (-not (Test-Path $path)) { Write-Host "  skip (not found): $path"; return }
    $before = Get-SizeMB $path
    if ($DryRun) { Write-Host ("  [dry-run] {0}: {1} MB   {2}" -f $label, $before, $path); return }
    $children = Get-ChildItem $path -Force -ErrorAction SilentlyContinue
    if (-not $children) {
        # single file path (e.g. MEMORY.DMP)
        Remove-Item $path -Force -ErrorAction SilentlyContinue
    } else {
        $children | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
    }
    $after = Get-SizeMB $path
    $freed = [math]::Round($before - $after, 2)
    if ($freed -lt 0) { $freed = 0 }
    $global:totalFreed += $freed
    Write-Host ("  {0}: freed {1} MB (was {2} MB)" -f $label, $freed, $before)
}

function Clear-FilesFilter($folder, $filter, $label){
    if (-not (Test-Path $folder)) { Write-Host "  skip (not found): $folder"; return }
    $files = Get-ChildItem $folder -Filter $filter -Force -ErrorAction SilentlyContinue
    if (-not $files) { Write-Host "  {0}: nothing to clean" -f $label; return }
    $before = [math]::Round(($files | Measure-Object Length -Sum).Sum/1MB, 2)
    if ($DryRun) { Write-Host ("  [dry-run] {0}: {1} MB   {2}" -f $label, $before, $folder); return }
    $files | Remove-Item -Force -ErrorAction SilentlyContinue
    $afterFiles = Get-ChildItem $folder -Filter $filter -Force -ErrorAction SilentlyContinue
    $after = 0
    if ($afterFiles) { $after = [math]::Round(($afterFiles | Measure-Object Length -Sum).Sum/1MB, 2) }
    $freed = [math]::Round($before - $after, 2)
    if ($freed -lt 0) { $freed = 0 }
    $global:totalFreed += $freed
    Write-Host ("  {0}: freed {1} MB (was {2} MB)" -f $label, $freed, $before)
}

$freeBefore = (Get-PSDrive C).Free
Write-Host ''
Write-Host '=================================================='
Write-Host '  PC Cleanup (no browsers touched) / تنظيف الجهاز'
if ($DryRun) { Write-Host '  *** DRY RUN - nothing will be deleted ***' }
Write-Host '=================================================='

Write-Host ''
Write-Host '[1] Temp folders / المجلدات المؤقتة'
Clear-Path "$env:LocalAppData\Temp" 'User Temp (%TEMP%)'
Clear-Path "$env:SystemRoot\Temp" 'Windows Temp'
Clear-Path "$env:SystemRoot\Prefetch" 'Prefetch'

Write-Host ''
Write-Host '[2] Recycle Bin / سلة المحذوفات'
if ($DryRun) { Write-Host '  [dry-run] Recycle Bin would be emptied' }
else { try { Clear-RecycleBin -Force -ErrorAction Stop; Write-Host '  Recycle Bin emptied' } catch { Write-Host '  Recycle Bin: nothing to clean / locked' } }

Write-Host ''
Write-Host '[3] Thumbnail & icon cache / كاش المصغرات'
Clear-FilesFilter "$env:LocalAppData\Microsoft\Windows\Explorer" 'thumbcache_*.db' 'Thumbnail cache'
Clear-FilesFilter "$env:LocalAppData\Microsoft\Windows\Explorer" 'iconcache_*.db' 'Icon cache'

Write-Host ''
Write-Host '[4] Shader caches / كاش كارت الشاشة (يتكون من جديد تلقائيا)'
Clear-Path "$env:LocalAppData\D3DSCache" 'DirectX shader cache'
Clear-Path "$env:LocalAppData\NVIDIA\DXCache" 'NVIDIA DXCache'
Clear-Path "$env:LocalAppData\NVIDIA\GLCache" 'NVIDIA GLCache'
Clear-Path "$env:LocalAppData\AMD\DxCache" 'AMD DxCache'

Write-Host ''
Write-Host '[5] Windows error reports & dumps / تقارير الاخطاء'
Clear-Path 'C:\ProgramData\Microsoft\Windows\WER\ReportArchive' 'WER ReportArchive'
Clear-Path 'C:\ProgramData\Microsoft\Windows\WER\ReportQueue' 'WER ReportQueue'
Clear-Path "$env:SystemRoot\Minidump" 'Minidumps'
Clear-Path "$env:SystemRoot\MEMORY.DMP" 'MEMORY.DMP'
Clear-Path "$env:LocalAppData\CrashDumps" 'App CrashDumps'

Write-Host ''
Write-Host '[6] Windows Update download cache / كاش تحديثات ويندوز'
if ($DryRun) {
    Clear-Path "$env:SystemRoot\SoftwareDistribution\Download" 'Windows Update Download'
} else {
    $svcOk = $true
    try { Stop-Service wuauserv -Force -ErrorAction Stop } catch { $svcOk = $false }
    try { Stop-Service bits -Force -ErrorAction SilentlyContinue } catch {}
    Clear-Path "$env:SystemRoot\SoftwareDistribution\Download" 'Windows Update Download'
    if ($svcOk) { try { Start-Service wuauserv -ErrorAction SilentlyContinue } catch {} }
    try { Start-Service bits -ErrorAction SilentlyContinue } catch {}
    if (Get-Command Delete-DeliveryOptimizationCache -ErrorAction SilentlyContinue) {
        try { Delete-DeliveryOptimizationCache -Force -ErrorAction Stop | Out-Null; Write-Host '  Delivery Optimization cache cleared' } catch {}
    }
}

Write-Host ''
Write-Host '[7] Dev caches (recreated automatically) / كاش ادوات التطوير'
Clear-Path "$env:LocalAppData\NuGet\v3-cache" 'NuGet http-cache'
if ($DryRun) {
    Write-Host '  [dry-run] npm cache clean / pip cache purge would run if present'
} else {
    if (Get-Command npm -ErrorAction SilentlyContinue) { npm cache clean --force 2>$null | Out-Null; Write-Host '  npm cache cleaned' }
    if (Get-Command pip -ErrorAction SilentlyContinue) { pip cache purge 2>$null | Out-Null; Write-Host '  pip cache purged' }
    elseif (Get-Command python -ErrorAction SilentlyContinue) { python -m pip cache purge 2>$null | Out-Null; Write-Host '  pip cache purged (python -m pip)' }
}

Write-Host ''
Write-Host '[8] Disk Cleanup (cleanmgr verylowdisk) / تنظيف القرص الرسمي'
if ($DryRun) { Write-Host '  [dry-run] cleanmgr /verylowdisk would run' }
else {
    try { Start-Process "$env:SystemRoot\System32\cleanmgr.exe" -ArgumentList '/verylowdisk' -Wait -WindowStyle Minimized -ErrorAction Stop; Write-Host '  Disk Cleanup done' }
    catch { Write-Host "  cleanmgr skipped: $($_.Exception.Message)" }
}

Write-Host ''
Write-Host '[9] DNS flush / مسح كاش الشبكة'
if ($DryRun) { Write-Host '  [dry-run] ipconfig /flushdns would run' }
else { ipconfig /flushdns | Out-Null; Write-Host '  DNS cache flushed' }

Write-Host ''
Write-Host '[10] Microsoft Store cache reset / اعادة ضبط كاش المتجر'
if ($DryRun) { Write-Host '  [dry-run] wsreset.exe would run (opens the Store)' }
else {
    try { Start-Process "$env:SystemRoot\System32\wsreset.exe" -ErrorAction Stop; Write-Host '  wsreset launched' } catch { Write-Host '  wsreset skipped' }
}

Write-Host ''
Write-Host '=================================================='
$freeAfter = (Get-PSDrive C).Free
$deltaMB = [math]::Round(($freeAfter - $freeBefore)/1MB, 2)
Write-Host ("  Freed by steps: {0} MB" -f $global:totalFreed)
Write-Host ("  Drive C free before: {0} MB -> after: {1} MB  (delta {2} MB)" -f [math]::Round($freeBefore/1MB,1), [math]::Round($freeAfter/1MB,1), $deltaMB)
Write-Host '  Browsers untouched: Chrome / Edge / Firefox / Brave / Opera'
Write-Host '=================================================='
Write-Host 'Done. / تم التنظيف بنجاح'
if (-not $NoPause -and -not $DryRun) { Read-Host 'Press Enter to close / اضغط Enter للاغلاق' }
