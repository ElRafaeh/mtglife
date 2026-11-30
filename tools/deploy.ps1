# Copia la app al Kindle (montado como D:) y el lanzador a su biblioteca.
# Uso: .\tools\deploy.ps1            (o -Drive E: si el Kindle está en otra letra)
param([string]$Drive = "D:")
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
if (-not (Test-Path "$Drive\documents")) { throw "No encuentro el Kindle en $Drive" }

New-Item -ItemType Directory -Force "$Drive\mtglife" | Out-Null
Copy-Item "$root\app\*" "$Drive\mtglife\" -Force

# wmctrl de KOReader no sirve (es soft-float); se usa xtitle.lua con luajit
if (Test-Path "$Drive\mtglife\wmctrl") { Remove-Item "$Drive\mtglife\wmctrl" -Force }
if (Test-Path "$Drive\mtglife\wm.log") { Remove-Item "$Drive\mtglife\wm.log" -Force }

# El lanzador tiene que llegar con finales de línea LF y sin BOM
$sh = [IO.File]::ReadAllText("$root\MTGLife.sh") -replace "`r`n", "`n"
[IO.File]::WriteAllText("$Drive\documents\MTGLife.sh", $sh, (New-Object System.Text.UTF8Encoding $false))

Get-ChildItem "$Drive\mtglife", "$Drive\documents\MTGLife.sh" | Select-Object FullName, Length | Format-Table -AutoSize
