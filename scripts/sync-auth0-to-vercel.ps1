# Sync Auth0-related keys from .env.local to Vercel production + preview
$ErrorActionPreference = 'Continue'
Set-Location 'c:\Git\Serenity'

$keys = @(
  'AUTH0_SECRET',
  'AUTH0_BASE_URL',
  'AUTH0_DOMAIN',
  'AUTH0_ISSUER_BASE_URL',
  'AUTH0_CLIENT_ID',
  'AUTH0_CLIENT_SECRET',
  'NEXT_PUBLIC_AUTH0_BASE_URL',
  'MANAGEMENT_AUTH0_CLIENT_ID',
  'MANAGEMENT_AUTH0_CLIENT_SECRET',
  'AUTH0_MANAGEMENT_ISSUER_BASE_URL',
  'APP_BASE_URL'
)

$vars = @{}
Get-Content .env.local | ForEach-Object {
  $line = $_.Trim()
  if (-not $line -or $line.StartsWith('#')) { return }
  $eq = $line.IndexOf('=')
  if ($eq -le 0) { return }
  $key = $line.Substring(0, $eq).Trim()
  $val = $line.Substring($eq + 1).Trim()
  if (($val.StartsWith('"') -and $val.EndsWith('"')) -or ($val.StartsWith("'") -and $val.EndsWith("'"))) {
    $val = $val.Substring(1, $val.Length - 2)
  }
  if ($keys -contains $key -and $val) { $vars[$key] = $val }
}

# Ensure production Auth0 base URL
$vars['AUTH0_BASE_URL'] = 'https://serenity-phi-green.vercel.app'
$vars['NEXT_PUBLIC_AUTH0_BASE_URL'] = 'https://serenity-phi-green.vercel.app'
$vars['APP_BASE_URL'] = 'https://serenity-phi-green.vercel.app'

$ok = 0
$fail = 0
foreach ($key in ($vars.Keys | Sort-Object)) {
  $value = $vars[$key]
  foreach ($envName in @('production', 'preview')) {
    $out = & npx vercel@latest env add $key $envName --yes --force --value $value 2>&1 | Out-String
    if ($LASTEXITCODE -eq 0 -or $out -match 'Overrode|Added|Saved') {
      Write-Host "set $key ($envName)"
      $ok++
    } else {
      Write-Host "fail $key ($envName)"
      $fail++
    }
  }
}
Write-Host "done ok=$ok fail=$fail"
