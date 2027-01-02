param([string]$Meddelande = "Uppdatering")
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
$idx = Get-Content -Path index.html -Raw -Encoding UTF8
if ($idx -match '\?v=(\d+)') {
  $gammal = [int]$matches[1]
  $ny = $gammal + 1
  foreach ($f in @("index.html", "admin.html")) {
    $t = (Get-Content -Path $f -Raw -Encoding UTF8) -replace "\?v=$gammal", "?v=$ny"
    Set-Content -Path $f -Value $t -Encoding UTF8
  }
  Write-Host "🔄 Version uppräknad: ?v=$gammal -> ?v=$ny (index.html & admin.html)" -ForegroundColor Cyan
}
git add .
git commit -m "$Meddelande (?v=$ny)"
git push -u origin main
Write-Host "🚀 Publicerat till GitHub Pages!" -ForegroundColor Green
