# Sync .env to Vercel production + preview (does not print secret values)
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
if (-not $root) { $root = 'c:\Git\Serenity' }
Set-Location $root

$overrides = @{
  AUTH0_BASE_URL = 'https://serenity.vercel.app'
  NEXT_PUBLIC_AUTH0_BASE_URL = 'https://serenity.vercel.app'
}

$vars = @{}
$skip = @('VERCEL_OIDC_TOKEN')
foreach ($file in @('.env', '.env.local')) {
  if (-not (Test-Path $file)) { continue }
  Get-Content $file | ForEach-Object {
    $line = $_.Trim()
    if (-not $line -or $line.StartsWith('#')) { return }
    $eq = $line.IndexOf('=')
    if ($eq -le 0) { return }
    $key = $line.Substring(0, $eq).Trim()
    $val = $line.Substring($eq + 1).Trim()
    if (($val.StartsWith('"') -and $val.EndsWith('"')) -or ($val.StartsWith("'") -and $val.EndsWith("'"))) {
      $val = $val.Substring(1, $val.Length - 2)
    }
    if ($key -and $val -and ($skip -notcontains $key)) { $vars[$key] = $val }
  }
}
foreach ($k in $overrides.Keys) { $vars[$k] = $overrides[$k] }

$ok = 0
$fail = 0
foreach ($key in ($vars.Keys | Sort-Object)) {
  $value = $vars[$key]
  foreach ($envName in @('production', 'preview')) {
    try {
      $out = & npx vercel@latest env add $key $envName --yes --force --value $value 2>&1 | Out-String
      if ($LASTEXITCODE -eq 0 -or $out -match 'Overrode|Added|Saved') {
        Write-Host "set $key ($envName)"
        $ok++
      } else {
        Write-Host "fail $key ($envName)"
        $fail++
      }
    } catch {
      Write-Host "fail $key ($envName)"
      $fail++
    }
  }
}
Write-Host "done ok=$ok fail=$fail"
