package handlers

import "rapiin-backend/algoritma"

// Keadaan penggabungan yang sedang dikerjakan user pada Soal Spesial merge sort.
// Pasangan i dan j pada pasangan_sekarang menunjuk posisi di dalam kiri dan kanan ini.
type mergeInfo struct {
	Penggabungan      int   `json:"penggabungan"`
	TotalPenggabungan int   `json:"total_penggabungan"`
	Kiri              []int `json:"kiri"`
	Kanan             []int `json:"kanan"`
	Hasil             []int `json:"hasil"` // hasil gabungan sementara sebelum langkah berikutnya
}

// Mengembalikan nil kalau langkah ke-k bukan langkah merge sort atau sudah habis.
func infoGabung(langkah []algoritma.Langkah, k int) *mergeInfo {
	if k < 0 || k >= len(langkah) || len(langkah[k].Kiri) == 0 {
		return nil
	}
	l := langkah[k]
	hasil := []int{}
	if k > 0 && langkah[k-1].Putaran == l.Putaran {
		hasil = langkah[k-1].Hasil
	}
	return &mergeInfo{
		Penggabungan:      l.Putaran,
		TotalPenggabungan: langkah[len(langkah)-1].Putaran,
		Kiri:              l.Kiri,
		Kanan:             l.Kanan,
		Hasil:             hasil,
	}
}
