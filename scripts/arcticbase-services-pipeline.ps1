param(
  [string]$SourceBlend = 'C:\Users\Admin\Downloads\the-unboxings\Arcticbase_Blender\Arcticbase_Studio_Services_Updated.blend',
  [string]$BlenderExecutable = 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe'
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
Push-Location $projectRoot
try {
  if (!(Test-Path -LiteralPath $SourceBlend)) { throw "Missing source: $SourceBlend" }
  $exportStarted = Get-Date
  Start-Process -FilePath $BlenderExecutable -ArgumentList @('--background','--factory-startup',('"'+$SourceBlend+'"'),'--python','scripts/arcticbase-services-export.py') -WindowStyle Hidden -Wait -RedirectStandardOutput '.arcticbase-export/services/export.log' -RedirectStandardError '.arcticbase-export/services/export-errors.log'
  # Blender may report an exit-time driver failure after successfully saving its GLB.
  $raw = Get-Item -LiteralPath .arcticbase-export/services/studio-raw.glb
  if ($raw.LastWriteTime -lt $exportStarted -or $raw.Length -lt 1000000) { throw 'A fresh complete studio export was not produced.' }
  & node scripts/repair-arcticbase-export.cjs .arcticbase-export/services/studio-raw.glb .arcticbase-export/services/studio-raw.glb --fronts-correct
  if ($LASTEXITCODE) { throw 'Material compatibility repair failed.' }
  & node scripts/arcticbase-services-materials.cjs .arcticbase-export/services/studio-raw.glb
  if ($LASTEXITCODE) { throw 'Original Neon material restoration failed.' }
  & npx.cmd --yes '@gltf-transform/cli' optimize .arcticbase-export/services/studio-raw.glb .arcticbase-export/services/studio-optimized.glb --compress draco --texture-compress webp --texture-size 2048 --simplify false --instance false --flatten false --join false --palette false --prune false
  if ($LASTEXITCODE) { throw 'Model compression failed.' }
  & node scripts/arcticbase-services-batch.cjs
  if ($LASTEXITCODE) { throw 'Service-preserving batching failed.' }
  Copy-Item -LiteralPath .arcticbase-export/services/studio-batched.glb -Destination public/models/arcticbase-studio.glb -Force
  & node scripts/validate-arcticbase-services.cjs
  if ($LASTEXITCODE) { throw 'Full-studio validation failed.' }
  Write-Output 'Updated the complete studio GLB. Increment MODEL_URL in arcticbase-scene.tsx before a production release.'
} finally {
  Pop-Location
}
