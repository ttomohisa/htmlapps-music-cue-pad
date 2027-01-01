param(
  [switch]$ForceDownload
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)

$required = @(
  "AGENTS.md",
  "APP_SPEC.md",
  "app.config.json",
  "assets\favicon.svg",
  "dependencies.json",
  "dependencies.lock.json",
  ".github\workflows\dependency-updates.yml",
  "components\confirm-dialog.html",
  "components\toast.html",
  "components\popover-menu.html",
  "components\setting-field.html",
  "components\async-state.html",
  "components\mobile-bottom-bar.html",
  "components\webrtc-qr-pairing.html",
  "docs\COMPONENTS.md",
  "docs\DEPENDENCIES.md",
  "docs\DEPENDENCIES.ja.md",
  "docs\COMPONENTS.ja.md",
  "docs\WEBRTC_QR_PAIRING.md",
  "docs\WEBRTC_QR_PAIRING.ja.md",
  "examples\dependencies.webrtc-qr.json",
  "src\index.template.html",
  "src\app-info.json",
  "scripts\expand-app-info.ps1",
  "build-standalone.ps1",
  "scripts\build-self-extract.ps1",
  "scripts\check-powershell-syntax.ps1",
  "scripts\dependency-tools.ps1",
  "scripts\check-dependency-updates.ps1",
  "scripts\sync-dependency-lock.ps1",
  "scripts\update-dependency.ps1",
  "scripts\verify-standalone.ps1",
  "scripts\verify-self-extract.ps1",
  "scripts\check-release-parity.cjs",
  "tests\release-parity.test.cjs",
  "README.md",
  "README.ja.md",
  "LICENSE",
  "THIRD_PARTY_NOTICES.md",
  "schemas\app-config.schema.json",
  "schemas\dependencies.schema.json",
  "schemas\dependencies-lock.schema.json"
)

foreach ($relative in $required) {
  $path = Join-Path $Root $relative
  if (-not (Test-Path $path)) { throw "Required repository file is missing: $relative" }
}

& (Join-Path $Root "scripts\check-powershell-syntax.ps1") -RootPath $Root

$mobileBottomBarPath = Join-Path $Root "components\mobile-bottom-bar.html"
$mobileBottomBarText = Get-Content -Raw -Encoding UTF8 $mobileBottomBarPath
$mobileBottomBarRequiredTokens = @(
  'position: fixed',
  'env(safe-area-inset-bottom)',
  'data-mobile-page-target',
  'app-mobile-page',
  'showPage',
  'currentPage',
  'data-mobile-target',
  'data-mobile-action',
  'disabled',
  'window.AppMobileBottomBar'
)
foreach ($token in $mobileBottomBarRequiredTokens) {
  if (-not $mobileBottomBarText.Contains($token)) {
    throw "components\mobile-bottom-bar.html is missing required behavior marker: $token"
  }
}


$componentContracts = @(
  @{ Path = "components\toast.html"; Tokens = @("window.AppToast", "actionLabel", "onAction", "env(safe-area-inset-bottom)") },
  @{ Path = "components\popover-menu.html"; Tokens = @("window.AppPopoverMenu", "data-popover-trigger", "aria-expanded", "Escape") },
  @{ Path = "components\setting-field.html"; Tokens = @("window.AppSettingField", "data-setting-custom", "data-setting-range", "settingchange") },
  @{ Path = "components\async-state.html"; Tokens = @("window.AppAsyncState", "invalidateSource", "captureGeneration", "isCurrent") },
  @{ Path = "components\webrtc-qr-pairing.html"; Tokens = @("window.AppWebRtcQrPairing", "iceServers:[]", "waitForIceComplete", "BarcodeDetector", "answerAutoRetryLimit", "StandaloneAssets", "createJoinAnswer", "payloadPrefix", "qrPrefix") }
)
foreach ($contract in $componentContracts) {
  $componentText = Get-Content -Raw -Encoding UTF8 (Join-Path $Root $contract.Path)
  foreach ($token in @($contract.Tokens)) {
    if (-not $componentText.Contains([string]$token)) {
      throw "$($contract.Path) is missing required behavior marker: $token"
    }
  }
}

$dependencyConfig = Get-Content -Raw -Encoding UTF8 (Join-Path $Root "dependencies.json") | ConvertFrom-Json
$dependencyLock = Get-Content -Raw -Encoding UTF8 (Join-Path $Root "dependencies.lock.json") | ConvertFrom-Json
if ([int]$dependencyLock.schemaVersion -ne 1) { throw "dependencies.lock.json must use schemaVersion 1." }
$configIds = @($dependencyConfig.dependencies | ForEach-Object { [string]$_.id })
$lockIds = @($dependencyLock.dependencies | ForEach-Object { [string]$_.id })
if ($configIds.Count -ne $lockIds.Count) { throw "dependencies.lock.json must contain exactly one entry for every dependency." }
foreach ($dependency in @($dependencyConfig.dependencies)) {
  $matches = @($dependencyLock.dependencies | Where-Object { [string]$_.id -eq [string]$dependency.id })
  if ($matches.Count -ne 1) { throw "dependencies.lock.json must contain exactly one lock entry for '$([string]$dependency.id)'." }
  if ([string]$matches[0].package -ne [string]$dependency.package -or [string]$matches[0].version -ne [string]$dependency.version) {
    throw "dependencies.lock.json does not match dependencies.json for '$([string]$dependency.id)'."
  }
}

$webrtcDependencyExample = Get-Content -Raw -Encoding UTF8 (Join-Path $Root "examples\dependencies.webrtc-qr.json") | ConvertFrom-Json
$webrtcDependencyIds = @($webrtcDependencyExample.dependencies | ForEach-Object { [string]$_.id })
foreach ($requiredDependencyId in @("qrcode-generator", "jsqr")) {
  if ($webrtcDependencyIds -notcontains $requiredDependencyId) {
    throw "examples\dependencies.webrtc-qr.json is missing required dependency: $requiredDependencyId"
  }
}

$sourceText = Get-Content -Raw -Encoding UTF8 (Join-Path $Root "src\index.template.html")
if (-not $sourceText.Contains("__EMBEDDED_ASSET_BUNDLE_JSON__")) { throw "src\index.template.html must embed the asset bundle JSON directly." }
if ($sourceText.Contains("__EMBEDDED_ASSET_BUNDLE_BASE64__")) { throw "Legacy double-Base64 asset bundle placeholder must not return." }
$iconPlaceholderCount = ([regex]::Matches($sourceText, [regex]::Escape("__APP_ICON_DATA_URI__"))).Count
if ($iconPlaceholderCount -ne 2) { throw "src\index.template.html must use __APP_ICON_DATA_URI__ exactly twice: favicon and header icon." }
if (-not $sourceText.Contains('id="appBrandIcon"')) { throw "src\index.template.html is missing the canonical header brand icon marker." }
foreach ($token in @("bytesAsync", "blobUrlAsync", "outputFilename", "window.AppToast")) {
  if (-not $sourceText.Contains($token)) { throw "src\index.template.html is missing required template behavior marker: $token" }
}

$builderText = Get-Content -Raw -Encoding UTF8 (Join-Path $Root "build-standalone.ps1")
foreach ($token in @("compressionSetting", "Compress-GzipBytes", "build-size-report.json", "sizeBudget", "DependencyLockPath", "tarballSha256", "__EMBEDDED_ASSET_BUNDLE_JSON__", "AppIconPath", "__APP_ICON_DATA_URI__")) {
  if (-not $builderText.Contains($token)) { throw "build-standalone.ps1 is missing required asset pipeline marker: $token" }
}
if ($builderText.Contains("__EMBEDDED_ASSET_BUNDLE_BASE64__")) { throw "build-standalone.ps1 must not wrap the full asset bundle in Base64." }

$selfExtractBuilderPath = Join-Path $Root "scripts\build-self-extract.ps1"
$selfExtractBuilderBytes = [System.IO.File]::ReadAllBytes($selfExtractBuilderPath)
$selfExtractBuilderStart = 0
if (
  $selfExtractBuilderBytes.Length -ge 3 -and
  $selfExtractBuilderBytes[0] -eq 0xef -and
  $selfExtractBuilderBytes[1] -eq 0xbb -and
  $selfExtractBuilderBytes[2] -eq 0xbf
) {
  $selfExtractBuilderStart = 3
}
for ($index = $selfExtractBuilderStart; $index -lt $selfExtractBuilderBytes.Length; $index += 1) {
  if ($selfExtractBuilderBytes[$index] -gt 0x7f) {
    throw "scripts\build-self-extract.ps1 must contain ASCII text only so Windows PowerShell 5.1 cannot corrupt loader text."
  }
}

$buildCompatibilityFiles = @(
  "build-standalone.ps1",
  "scripts\expand-app-info.ps1",
  "scripts\build-self-extract.ps1",
  "scripts\check-powershell-syntax.ps1",
  "scripts\verify-standalone.ps1",
  "scripts\verify-self-extract.ps1",
  "scripts\dependency-tools.ps1",
  "scripts\check-dependency-updates.ps1",
  "scripts\sync-dependency-lock.ps1",
  "scripts\update-dependency.ps1"
)
foreach ($relative in $buildCompatibilityFiles) {
  $compatibilityPath = Join-Path $Root $relative
  $compatibilityText = Get-Content -Raw -Encoding UTF8 $compatibilityPath
  if ($compatibilityText -match '(?i)\bGet-FileHash\b') {
    throw "$relative must not depend on Get-FileHash; use the .NET SHA-256 helper for broader Windows PowerShell compatibility."
  }
  if ($compatibilityText -match '::new\s*\(') {
    throw "$relative must not use ::new(); use New-Object or older-compatible .NET construction syntax."
  }
}

# Regression check: dependency update reporting must handle both zero dependencies and one disabled dependency without network access.
$dependencyUpdateCheckPath = Join-Path $Root "scripts\check-dependency-updates.ps1"
$dependencyUpdateTestRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("single-html-template-dependency-check-" + [Guid]::NewGuid().ToString("N"))
$dependencyUpdateCases = @(
  @{
    Name = "empty"
    Json = '{"dependencies":[]}'
    DependencyCount = 0
    CheckedCount = 0
    DisabledCount = 0
  },
  @{
    Name = "single-disabled"
    Json = '{"dependencies":[{"id":"fixture","package":"fixture-package","version":"1.0.0","updates":{"enabled":false,"policy":"manual"}}]}'
    DependencyCount = 1
    CheckedCount = 0
    DisabledCount = 1
  }
)
try {
  New-Item -ItemType Directory -Force -Path $dependencyUpdateTestRoot | Out-Null
  foreach ($case in $dependencyUpdateCases) {
    $caseRoot = Join-Path $dependencyUpdateTestRoot ([string]$case.Name)
    New-Item -ItemType Directory -Force -Path $caseRoot | Out-Null
    $caseDependenciesPath = Join-Path $caseRoot "dependencies.json"
    $caseJsonOutput = Join-Path $caseRoot "report.json"
    $caseMarkdownOutput = Join-Path $caseRoot "report.md"
    [System.IO.File]::WriteAllText($caseDependenciesPath, [string]$case.Json, (New-Object System.Text.UTF8Encoding($false)))
    & $dependencyUpdateCheckPath -DependenciesPath $caseDependenciesPath -JsonOutput $caseJsonOutput -MarkdownOutput $caseMarkdownOutput
    $caseReport = Get-Content -Raw -Encoding UTF8 $caseJsonOutput | ConvertFrom-Json
    if ([int]$caseReport.dependencyCount -ne [int]$case.DependencyCount) { throw "Dependency update regression '$($case.Name)' reported an unexpected dependencyCount." }
    if ([int]$caseReport.checkedCount -ne [int]$case.CheckedCount) { throw "Dependency update regression '$($case.Name)' reported an unexpected checkedCount." }
    if ([int]$caseReport.disabledCount -ne [int]$case.DisabledCount) { throw "Dependency update regression '$($case.Name)' reported an unexpected disabledCount." }
    if ([int]$caseReport.updateCount -ne 0) { throw "Dependency update regression '$($case.Name)' must not report updates." }
  }
} finally {
  Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $dependencyUpdateTestRoot
}

# Regression check: runtime identifiers like __APP_INTERNAL_STATE__ are not build placeholders.
$verifyPath = Join-Path $Root "scripts\verify-standalone.ps1"
$tempVerifyPath = Join-Path ([System.IO.Path]::GetTempPath()) ("single-html-template-verify-" + [Guid]::NewGuid().ToString("N") + ".html")
$syntheticHtml = @'
<!doctype html>
<html><head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'">
</head><body><script>const __APP_INTERNAL_STATE__ = 1;</script></body></html>
'@
try {
  [System.IO.File]::WriteAllText($tempVerifyPath, $syntheticHtml, (New-Object System.Text.UTF8Encoding($false)))
  & $verifyPath -Path $tempVerifyPath -RequireNetworkBlock $true -RequireCanonicalIcon $false
} finally {
  Remove-Item -Force -ErrorAction SilentlyContinue $tempVerifyPath
}

$app = Get-Content -Raw -Encoding UTF8 (Join-Path $Root "app.config.json") | ConvertFrom-Json
if ([string]::IsNullOrWhiteSpace([string]$app.name)) { throw "app.config.json: name is required" }
if ([string]::IsNullOrWhiteSpace([string]$app.slug)) { throw "app.config.json: slug is required" }
if ([string]::IsNullOrWhiteSpace([string]$app.version)) { throw "app.config.json: version is required" }

$buildArguments = @{}
if ($ForceDownload) { $buildArguments.ForceDownload = $true }
# Compare against a custom-output build before the default build can repair stale tracked HTML.
$parityRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("music-cue-release-parity-" + [Guid]::NewGuid().ToString("N"))
try {
  $freshReleasePath = Join-Path $parityRoot "index.html"
  & (Join-Path $Root "build-standalone.ps1") @buildArguments -OutputPath $freshReleasePath -SkipSelfExtract
  & node (Join-Path $Root "scripts\check-release-parity.cjs") $freshReleasePath (Join-Path $Root "music-cue-pad.html")
  if ($LASTEXITCODE -ne 0) { throw "Tracked release is stale; run build-standalone.ps1 and commit music-cue-pad.html." }
} finally {
  Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $parityRoot
}

& (Join-Path $Root "build-standalone.ps1") @buildArguments

# WebRTC readiness DataChannel regression
$webrtcReadyText = Get-Content -Raw -Encoding UTF8 (Join-Path $Root "components\webrtc-qr-pairing.html")
if (-not $webrtcReadyText.Contains("readyChannelLabel: null")) {
  throw "WebRTC component is missing readyChannelLabel."
}
if (-not $webrtcReadyText.Contains("requireReadyChannelOpen: true")) {
  throw "WebRTC component is missing requireReadyChannelOpen."
}
if (-not $webrtcReadyText.Contains("readyChannelLabel is required when createDefaultChannel is false")) {
  throw "Custom WebRTC DataChannel layouts must require readyChannelLabel."
}
if (-not $webrtcReadyText.Contains("options.requireReadyChannelOpen!==false&&(!readyChannel||readyChannel.readyState!=='open')")) {
  throw "WebRTC application-ready must wait for the designated DataChannel to open."
}


# Playback behavior regression tests (Node.js is a development-only requirement).
& node --test (Join-Path $Root "tests/next-cue.test.cjs") (Join-Path $Root "tests/cue-jump.test.cjs") (Join-Path $Root "tests/exported-player.test.cjs") (Join-Path $Root "tests/cue-reorder.test.cjs") (Join-Path $Root "tests/header.test.cjs") (Join-Path $Root "tests/modal-scroll-contract.test.cjs") (Join-Path $Root "tests/player-scroll-contract.test.cjs") (Join-Path $Root "tests/export-focus.test.cjs") (Join-Path $Root "tests/cue-integrity.test.cjs") (Join-Path $Root "tests/cue-confirm-delete.test.cjs") (Join-Path $Root "tests/backup-availability.test.cjs") (Join-Path $Root "tests/persistence-audio-races.test.cjs")
if ($LASTEXITCODE -ne 0) { throw "Playback regression tests failed." }

# Release synchronization and pre-build drift regression tests (isolated temporary copies).
& node --test (Join-Path $Root "tests/release-parity.test.cjs")
if ($LASTEXITCODE -ne 0) { throw "Release parity regression tests failed." }

# Run the same behavioral contracts on every distributed runtime, including decoded gzip.
& node --test (Join-Path $Root "tests/runtime-artifacts.test.cjs")
if ($LASTEXITCODE -ne 0) { throw "Distributed runtime regression tests failed." }

# Prepare the release payload without publishing anything. Confirm file hashes and
# archive integrity, including both standalone HTML formats.
$releaseProbeRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("music-cue-release-probe-" + [Guid]::NewGuid().ToString("N"))
try {
  & (Join-Path $Root "scripts/prepare-release.ps1") -OutputDirectory $releaseProbeRoot
  $version = [string]((Get-Content -Raw -Encoding UTF8 (Join-Path $Root "app.config.json") | ConvertFrom-Json).version)
  $base = "htmlapps-music-cue-pad-v$version"
  $assetNames = @("$base.html", "$base.self-extract.html", "$base.zip")
  $checksums = @(Get-Content -Encoding UTF8 (Join-Path $releaseProbeRoot "SHA256SUMS.txt"))
  foreach ($name in $assetNames) {
    $file = Join-Path $releaseProbeRoot $name
    if (-not (Test-Path -LiteralPath $file)) { throw "Release asset missing: $name" }
    $algorithm = [System.Security.Cryptography.SHA256]::Create()
    try {
      $hex = [BitConverter]::ToString($algorithm.ComputeHash([System.IO.File]::ReadAllBytes($file))).Replace("-", "").ToLowerInvariant()
    } finally {
      $algorithm.Dispose()
    }
    if ($checksums -notcontains "$hex  $name") { throw "Invalid SHA256SUMS entry: $name" }
  }
  if (-not (Test-Path -LiteralPath (Join-Path $releaseProbeRoot "release-notes.md"))) {
    throw "Versioned release notes were not generated."
  }
  $expanded = Join-Path $releaseProbeRoot "unpacked"
  Expand-Archive -LiteralPath (Join-Path $releaseProbeRoot "$base.zip") -DestinationPath $expanded -Force
  foreach ($file in @("$base.html", "$base.self-extract.html", "README.md", "README.ja.md", "LICENSE", "THIRD_PARTY_NOTICES.md")) {
    if (-not (Test-Path -LiteralPath (Join-Path $expanded $file))) { throw "Release ZIP is missing $file" }
  }
  # Check the links actually shipped, including each localized README screenshot.
  foreach ($readme in @("README.md", "README.ja.md")) {
    $markdown = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $expanded $readme)
    foreach ($link in [regex]::Matches($markdown, '\]\((?![a-zA-Z]+:|#)([^)#\s]+)')) {
      $target = $link.Groups[1].Value
      if (-not (Test-Path -LiteralPath (Join-Path $expanded $target) -PathType Leaf)) {
        throw "Release ZIP has a broken link in ${readme}: $target"
      }
    }
  }
} finally {
  Remove-Item -LiteralPath $releaseProbeRoot -Recurse -Force -ErrorAction SilentlyContinue
}

Write-Host "[OK] Repository check passed." -ForegroundColor Green

# Keep internal QA/implementation prose out of user-facing help.
& node (Join-Path $Root "tests/help-copy.test.cjs")
if ($LASTEXITCODE -ne 0) { throw "User-facing help copy regression failed." }
