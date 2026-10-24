# Menyiapkan backend\.env untuk pertama kali.
# - Tidak pernah menimpa .env yang sudah ada.
# - Mengisi JWT_SECRET dengan nilai acak yang aman.
# - Nilai lain disalin dari .env.example; isi sisanya (ADMIN_*) secara manual.
#
# Cara pakai (dari folder backend):
#   powershell -ExecutionPolicy Bypass -File .\siapkan-env.ps1

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (Test-Path ".env") {
    Write-Host ".env sudah ada, tidak diubah."
    exit 0
}
if (-not (Test-Path ".env.example")) {
    Write-Host "Berkas .env.example tidak ditemukan di folder ini."
    exit 1
}

# Kunci acak 48 byte dari generator yang aman secara kriptografi
$bytes = New-Object byte[] 48
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$rng.Dispose()
$rahasia = [Convert]::ToBase64String($bytes)

$baris = Get-Content ".env.example" | ForEach-Object {
    if ($_ -match '^JWT_SECRET=') { "JWT_SECRET=$rahasia" } else { $_ }
}

# Tulis tanpa BOM agar pembaca .env tidak salah membaca nama variabel pertama
$tujuan = Join-Path $PSScriptRoot ".env"
[System.IO.File]::WriteAllLines($tujuan, [string[]]$baris)

Write-Host ".env dibuat. JWT_SECRET sudah diisi otomatis."
Write-Host "Langkah berikutnya: buka .env, isi ADMIN_NAMA, ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD"
Write-Host "dan sesuaikan DB_* bila pengaturan MySQL kalian berbeda. Jangan commit .env."
