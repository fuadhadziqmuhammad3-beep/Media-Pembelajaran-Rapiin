package handlers

import "strconv"

const (
	perHalamanBawaan = 10
	perHalamanMaks   = 100
	halamanMaks      = 1000000
)

// Membaca ?halaman= dan ?per_halaman= dengan aman.
// Nilai kosong, bukan angka, nol, atau negatif diganti nilai bawaan.
func bacaPaginasi(halamanStr, perStr string) (halaman, perHalaman int) {
	halaman = 1
	if n, err := strconv.Atoi(halamanStr); err == nil && n > 0 {
		halaman = n
	}
	if halaman > halamanMaks {
		halaman = halamanMaks
	}

	perHalaman = perHalamanBawaan
	if n, err := strconv.Atoi(perStr); err == nil && n > 0 {
		perHalaman = n
	}
	if perHalaman > perHalamanMaks {
		perHalaman = perHalamanMaks
	}
	return halaman, perHalaman
}

func hitungTotalHalaman(total, perHalaman int) int {
	if total <= 0 || perHalaman <= 0 {
		return 0
	}
	return (total + perHalaman - 1) / perHalaman
}
