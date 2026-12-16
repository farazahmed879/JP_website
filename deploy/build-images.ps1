<#
  Builds the jamipartners.com images on this PC and pushes them to Docker Hub.
  Needs Docker Desktop running and "docker login" as farazshaikh879 (done once).

    .\deploy\build-images.ps1 -Tag v1.0.2
    -> farazshaikh879/jp-api:v1.0.2 and farazshaikh879/jp-web:v1.0.2, both also as :latest

  Then in Portainer: Stacks > jamipartners > Pull and redeploy.
  The same images run on any address: the site URL is set in the Portainer stack, not here.
#>
param(
  [Parameter(Mandatory = $true)][ValidatePattern('^v?[0-9A-Za-z][A-Za-z0-9_.-]{0,127}$')][string]$Tag,
  # Docker Hub user (image name prefix).
  [string]$Registry = "farazshaikh879"
)

# Docker writes progress to stderr; success is judged by its exit code, not by stderr output
# (Windows PowerShell 5.1 would otherwise stop on the first progress line).
$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root -ErrorAction Stop

function Invoke-Step([string]$what, [scriptblock]$cmd) {
  Write-Host "`n==> $what" -ForegroundColor Cyan
  & $cmd
  if ($LASTEXITCODE -ne 0) { throw "Failed: $what" }
}

foreach ($app in @("api", "web")) {
  $image = "$Registry/jp-${app}:$Tag"
  $latest = "$Registry/jp-${app}:latest"
  # linux/amd64: the droplet's platform, also when this PC is ARM.
  Invoke-Step "Build $image" { docker build --platform linux/amd64 -f "apps/$app/Dockerfile" -t $image -t $latest . }
  Invoke-Step "Push $image" { docker push $image }
  Invoke-Step "Push $latest" { docker push $latest }
}

Write-Host "`nDone. In Portainer: Stacks > jamipartners > Pull and redeploy." -ForegroundColor Green
Write-Host "(To stay on a version instead, set IMAGE_TAG=$Tag on the stack.)" -ForegroundColor Green
