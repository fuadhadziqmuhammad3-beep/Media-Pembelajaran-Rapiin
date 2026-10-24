package algoritma

import (
	"fmt"
	"strconv"
	"strings"
)

type mergeSort struct{}

func init() {
	daftarkan("merge_sort", mergeSort{})
}

func (mergeSort) KodeC(arah string) []string {
	pembanding := "<="
	if arah == "turun" {
		pembanding = ">="
	}
	return []string{
		"void gabung(int a[], int kiri, int tengah, int kanan) {",
		"    int L[8], R[8];",
		"    int nL = tengah - kiri + 1, nR = kanan - tengah;",
		"    for (int x = 0; x < nL; x++) L[x] = a[kiri + x];",
		"    for (int y = 0; y < nR; y++) R[y] = a[tengah + 1 + y];",
		"    int i = 0, j = 0, k = kiri;",
		"    while (i < nL && j < nR) {",
		"        if (L[i] " + pembanding + " R[j]) {",
		"            a[k++] = L[i++];",
		"        } else {",
		"            a[k++] = R[j++];",
		"        }",
		"    }",
		"    while (i < nL) a[k++] = L[i++];",
		"    while (j < nR) a[k++] = R[j++];",
		"}",
		"",
		"void mergeSort(int a[], int kiri, int kanan) {",
		"    if (kiri < kanan) {",
		"        int tengah = kiri + (kanan - kiri + 1) / 2 - 1;",
		"        mergeSort(a, kiri, tengah);",
		"        mergeSort(a, tengah + 1, kanan);",
		"        gabung(a, kiri, tengah, kanan);",
		"    }",
		"}",
	}
}

func daftarAngka(x []int) string {
	s := make([]string, len(x))
	for i, v := range x {
		s[i] = strconv.Itoa(v)
	}
	return strings.Join(s, ", ")
}

// Pemecahan daftar dilakukan otomatis (bagian kiri = setengah dari daftar, dibulatkan
// ke bawah). User hanya menggabungkan: satu langkah = membandingkan dua elemen terdepan
// bagian kiri dan kanan, lalu mengambil salah satunya. Kalau salah satu bagian sudah
// habis, sisa bagian lainnya otomatis disalin dan tidak dihitung sebagai langkah.
// Urutan penggabungan mengikuti rekursi: bagian kiri selesai dulu, lalu bagian kanan.
func (mergeSort) HitungLangkah(data []int, arah string) []Langkah {
	a := append([]int(nil), data...)
	turun := arah == "turun"
	sebut := "kecil"
	if turun {
		sebut = "besar"
	}
	var hasil []Langkah
	penggabungan := 0

	var urut func(lo, hi int)
	urut = func(lo, hi int) {
		if lo >= hi {
			return
		}
		tengah := lo + (hi-lo+1)/2 - 1
		urut(lo, tengah)
		urut(tengah+1, hi)

		penggabungan++
		kiri := append([]int(nil), a[lo:tengah+1]...)
		kanan := append([]int(nil), a[tengah+1:hi+1]...)
		i, j := 0, 0
		var gabung []int

		for i < len(kiri) && j < len(kanan) {
			l := Langkah{
				Aksi:    AksiAmbil,
				I:       i,
				J:       j,
				Putaran: penggabungan,
				Kiri:    append([]int(nil), kiri...),
				Kanan:   append([]int(nil), kanan...),
			}

			ambilKiri := kiri[i] < kanan[j]
			if turun {
				ambilKiri = kiri[i] > kanan[j]
			}
			if ambilKiri {
				l.Sisi = SisiKiri
				l.BarisKode = []int{7, 8, 9}
				l.Penjelasan = fmt.Sprintf("Penggabungan %d: bandingkan elemen terdepan bagian kiri (%d) dengan bagian kanan (%d). %d lebih %s dari %d, jadi ambil %d dari bagian kiri.",
					penggabungan, kiri[i], kanan[j], kiri[i], sebut, kanan[j], kiri[i])
				gabung = append(gabung, kiri[i])
				i++
			} else {
				l.Sisi = SisiKanan
				l.BarisKode = []int{7, 8, 10, 11}
				l.Penjelasan = fmt.Sprintf("Penggabungan %d: bandingkan elemen terdepan bagian kiri (%d) dengan bagian kanan (%d). %d lebih %s dari %d, jadi ambil %d dari bagian kanan.",
					penggabungan, kiri[i], kanan[j], kanan[j], sebut, kiri[i], kanan[j])
				gabung = append(gabung, kanan[j])
				j++
			}

			// Sisa salah satu bagian disalin otomatis setelah bagian lainnya habis
			if i == len(kiri) && j < len(kanan) {
				l.Penjelasan += fmt.Sprintf(" Bagian kiri sudah habis, jadi sisa bagian kanan (%s) langsung disalin ke hasil gabungan.", daftarAngka(kanan[j:]))
				l.BarisKode = append(l.BarisKode, 15)
				gabung = append(gabung, kanan[j:]...)
				j = len(kanan)
			} else if j == len(kanan) && i < len(kiri) {
				l.Penjelasan += fmt.Sprintf(" Bagian kanan sudah habis, jadi sisa bagian kiri (%s) langsung disalin ke hasil gabungan.", daftarAngka(kiri[i:]))
				l.BarisKode = append(l.BarisKode, 14)
				gabung = append(gabung, kiri[i:]...)
				i = len(kiri)
			}

			// Susunan seluruh daftar: hasil gabungan di depan, sisanya mengikuti
			s := append([]int(nil), a...)
			copy(s[lo:], gabung)
			copy(s[lo+len(gabung):], append(append([]int(nil), kiri[i:]...), kanan[j:]...))
			l.Susunan = s
			l.Hasil = append([]int(nil), gabung...)
			hasil = append(hasil, l)
		}
		copy(a[lo:], gabung)
	}
	urut(0, len(a)-1)
	return hasil
}
