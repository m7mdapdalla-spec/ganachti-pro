param([string]$OutDir = "D:\Factory_Data\backups\auto")
$ErrorActionPreference = "Stop"
$stamp = Get-Date -Format "yyyyMMdd_HHmmss"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$files = @("orders.json","recipes.json","inventory.json","sales.json","daily.json","finished.json","wip.json","payroll.json","packaging.json","cleaning.json","session.json","factory_pro_db.json","ChocolateFactoryPro.html","sw.js","manifest.json")
$dest = Join-Path $OutDir "backup_$stamp"
New-Item -ItemType Directory -Force -Path $dest | Out-Null
foreach($f in $files){ if(Test-Path "D:\Factory_Data\$f"){ Copy-Item -LiteralPath "D:\Factory_Data\$f" -Destination (Join-Path $dest $f) -Force } }
Compress-Archive -Path (Join-Path $dest '*') -DestinationPath ($dest + '.zip') -Force
Remove-Item -Recurse -Force $dest
Get-ChildItem $OutDir -Filter 'backup_*.zip' | Sort-Object LastWriteTime -Descending | Select-Object -Skip 30 | Remove-Item -Force -ErrorAction SilentlyContinue
Write-Output "BACKUP_OK $dest.zip"
