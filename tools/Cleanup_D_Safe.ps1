
# ============================================================
#  D: Safe Cleanup (WHITELIST only) | تنظيف D بأمان
#  Only known temp/cache/test-artifact folders are touched.
#  Personal files (videos/photos/documents), the factory
#  program and its data/backups are REFUSED by guard below.
#  ملفاتك الشخصية والبرنامج محميين - لن يتم مسحهم نهائيا
# ============================================================
param([switch]$DryRun, [switch]$NoPause)
$ErrorActionPreference = 'SilentlyContinue'
$global:totalFreed = 0
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}
try { chcp 65001 >$null } catch {}

$protectedRoots = @(
    'D:\Factory_Data\backups',
    'D:\Factory_Data\_cloud_deploy',
    'D:\Factory_Data\tools\tessdata',
    'D:\Factory_Data\vendor',
    'D:\Factory_Data\.git',
    'D:\Video',
    'D:\films',
    'D:\Camera Roll',
    'D:\Image',
    'D:\Ganachti plus',
    'D:\Quality',
    'D:\Quraan',
    'D:\مرسول من ايمن',
    'D:\TEST A',
    'D:\المواصفات القياسية المصرية',
    'D:\WindowsApps',
    'D:\XboxGames',
    'D:\System Volume Information',
    'D:\Program Files',
    'D:\Programs'
)

function Test-Protected($p){
    try { $full = [IO.Path]::GetFullPath($p).TrimEnd('\') } catch { return $true }
    foreach ($r in $protectedRoots) {
        try { $rf = [IO.Path]::GetFullPath($r).TrimEnd('\') } catch { continue }
        if ($full -eq $rf -or $full.StartsWith($rf + '\')) { return $true }
    }
    return $false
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

function Clear-Whitelist($path, $label){
    if (Test-Protected $path) { Write-Host "  REFUSED (protected): $path"; return }
    if (-not (Test-Path $path)) { Write-Host "  skip (not found): $path"; return }
    $before = Get-SizeMB $path
    if ($DryRun) { Write-Host ("  [dry-run] {0}: {1} MB   {2}" -f $label, $before, $path); return }
    $children = Get-ChildItem $path -Force -ErrorAction SilentlyContinue
    if (-not $children) { Remove-Item $path -Force -ErrorAction SilentlyContinue }
    else { $children | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue }
    $after = Get-SizeMB $path
    $freed = [math]::Round($before - $after, 2)
    if ($freed -lt 0) { $freed = 0 }
    $global:totalFreed += $freed
    Write-Host ("  {0}: freed {1} MB (was {2} MB)" -f $label, $freed, $before)
}

$freeBefore = (Get-PSDrive D).Free
Write-Host ''
Write-Host '=================================================='
Write-Host '  D: Safe Cleanup (whitelist only) / تنظيف D بأمان'
if ($DryRun) { Write-Host '  *** DRY RUN - nothing will be deleted ***' }
Write-Host '=================================================='

Write-Host ''
Write-Host '[1] D Recycle Bin / سلة محذوفات D'
Clear-Whitelist 'D:\$RECYCLE.BIN' 'D Recycle Bin'

Write-Host ''
Write-Host '[2] Top-level temp folders (if any) / مجلدات مؤقتة في جذر D'
Clear-Whitelist 'D:\Temp' 'D:\Temp'
Clear-Whitelist 'D:\tmp' 'D:\tmp'

Write-Host ''
Write-Host '[3] Factory_Data test artifacts / مخلفات اختبارات البرنامج'
$exp = 'D:\Factory_Data\exports'
if (Test-Path $exp) {
    $arts = Get-ChildItem $exp -Force -ErrorAction SilentlyContinue | Where-Object { $_.Name -like '_pcheck*' -or $_.Name -like '_pshot*' -or $_.Name -like '_pv*' -or $_.Name -like '_test_*' }
    if ($arts) { foreach ($a in $arts) { Clear-Whitelist $a.FullName 'test artifact' } }
    else { Write-Host '  no test artifacts found (your export files are untouched)' }
} else { Write-Host '  exports folder not found' }

Write-Host ''
Write-Host '[4] Python bytecode caches / كاش بايثون (يتكون من جديد)'
$pycs = Get-ChildItem 'D:\Factory_Data' -Directory -Recurse -Filter '__pycache__' -ErrorAction SilentlyContinue | Where-Object { -not (Test-Protected $_.FullName) }
if ($pycs) { foreach ($p in $pycs) { Clear-Whitelist $p.FullName '__pycache__' } }
else { Write-Host '  no __pycache__ found' }

Write-Host ''
Write-Host '[5] node_modules .cache (if any) / كاش بناء الواجهات'
$caches = Get-ChildItem 'D:\Factory_Data' -Directory -Recurse -Filter '.cache' -ErrorAction SilentlyContinue | Where-Object { $_.Parent.Name -eq 'node_modules' -and -not (Test-Protected $_.FullName) }
if ($caches) { foreach ($c in $caches) { Clear-Whitelist $c.FullName 'node_modules/.cache' } }
else { Write-Host '  no node_modules .cache found' }

Write-Host ''
Write-Host '=================================================='
Write-Host '  PROTECTED (never touched): your videos/photos/documents,'
Write-Host '  Factory_Data program + backups + _cloud_deploy + tessdata/vendor'
Write-Host '  الملفات الشخصية والبرنامج محميين ولن يتم مسحهم'
$freeAfter = (Get-PSDrive D).Free
Write-Host ("  Freed by steps: {0} MB" -f $global:totalFreed)
Write-Host ("  Drive D free before: {0} MB -> after: {1} MB" -f [math]::Round($freeBefore/1MB,1), [math]::Round($freeAfter/1MB,1))
Write-Host '=================================================='
Write-Host 'Done. / تم التنظيف بأمان'
if (-not $NoPause -and -not $DryRun) { Read-Host 'Press Enter to close / اضغط Enter للاغلاق' }
