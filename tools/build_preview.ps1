# Genera la vista previa (una sola página HTML) a partir de los archivos de la app.
param([string]$Out = "$PSScriptRoot\..\preview\contador-mtg.html")
$root = Split-Path $PSScriptRoot -Parent
$t = [IO.File]::ReadAllText("$PSScriptRoot\preview_template.html")
$css = [IO.File]::ReadAllText("$root\app\style.css")
$js = [IO.File]::ReadAllText("$root\app\script.js")
$html = $t.Replace("/*__CSS__*/", $css).Replace("/*__JS__*/", $js)
New-Item -ItemType Directory -Force (Split-Path $Out -Parent) | Out-Null
[IO.File]::WriteAllText($Out, $html, (New-Object System.Text.UTF8Encoding $false))
"built " + $html.Length + " -> " + (Resolve-Path $Out)
