# Uji unggah gambar RAPIIN. Jalankan dari PowerShell: .\uji-gambar.ps1
$base  = "http://localhost:8080"
$email = "fuadhadziqmuhammad3@gmail.com"
function Cari($o, $k) {
  if ($null -eq $o -or $o -is [string] -or $o -is [ValueType]) { return $null }
  if ($o.PSObject.Properties.Name -contains $k -and $null -ne $o.$k -and $o.$k -isnot [System.Management.Automation.PSCustomObject]) { return $o.$k }
  foreach ($p in $o.PSObject.Properties) { $r = Cari $p.Value $k; if ($null -ne $r) { return $r } }
  return $null
}
$sec   = Read-Host "Password admin" -AsSecureString
$pw    = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))

$login = Invoke-RestMethod -Method Post -Uri "$base/api/auth/login" -ContentType "application/json" -Body (@{email=$email;password=$pw} | ConvertTo-Json)
$t = Cari $login "token"
if (-not $t) { Write-Host "Login gagal, berhenti." -ForegroundColor Red; exit 1 }

$h = @{ Authorization = "Bearer $t" }
$body = @{ judul="Uji Gambar $(Get-Random)"; isi_materi="uji"; algoritma="bubble_sort"; urutan=(Get-Random -Minimum 900 -Maximum 90000) } | ConvertTo-Json
$m  = Invoke-RestMethod -Method Post -Uri "$base/api/admin/materi" -Headers $h -ContentType "application/json" -Body $body
$id = Cari $m "id_materi"
if (-not $id) { Write-Host "Gagal membuat materi uji. Isi response:" -ForegroundColor Red; $m | ConvertTo-Json -Depth 6; exit 1 }
Write-Host "Materi uji: $id"

$dir = Join-Path $env:TEMP "rapiin-uji"; New-Item -ItemType Directory -Force $dir | Out-Null
function Buat($nama, $ukuran, [byte[]]$magic) {
  $p = Join-Path $dir $nama
  $b = New-Object byte[] $ukuran; (New-Object Random).NextBytes($b); [Array]::Copy($magic, $b, $magic.Length)
  [IO.File]::WriteAllBytes($p, $b); return $p
}
$png = [byte[]](0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A)
$f16  = Buat "kecil16.png" 1600000 $png
$f22  = Buat "besar22.png" 2300000 $png
$f01  = Buat "tipis.png"   100000  $png
$txt  = Join-Path $dir "palsu.png"; Set-Content $txt "ini teks biasa, bukan gambar"

function Up($file, $label, $harap) {
  $o = curl.exe -s -w "`n%{http_code}" -H "Authorization: Bearer $t" -F "gambar=@$file" "$base/api/admin/materi/$id/gambar"
  $kode = ($o -split "`n")[-1]
  $ok = if ($harap -eq "ok") { $kode -match '^2' } else { $kode -match '^4' }
  Write-Host ("{0,-42} -> {1}  {2}" -f $label, $kode, $(if ($ok) {"OK"} else {"TIDAK SESUAI (harap: $harap)"})) -ForegroundColor $(if ($ok) {"Green"} else {"Red"})
  if (-not $ok) { Write-Host "   isi: $(($o -split "`n")[0])" }
}
Up $f16 "1,6 MB (harus lolos) [gambar 1]" "ok"
Up $f22 "2,2 MB (harus ditolak)" "tolak"
Up $txt "teks bertameng .png (harus ditolak)" "tolak"
2..5 | ForEach-Object { Up $f01 "100 KB [gambar $_]" "ok" }
Up $f01 "gambar ke-6 (harus ditolak, maks 5)" "tolak"

Write-Host "`nMateri uji dihapus..."
try { Invoke-RestMethod -Method Delete -Uri "$base/api/admin/materi/$id" -Headers $h | Out-Null; Write-Host "terhapus" } catch { Write-Host "gagal hapus materi $id : $($_.Exception.Message)" -ForegroundColor Yellow }
Write-Host "Cek folder uploads\ : apakah file gambar uji ikut terhapus?"
