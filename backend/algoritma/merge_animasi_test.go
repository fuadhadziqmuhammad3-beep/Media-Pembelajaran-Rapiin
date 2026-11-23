package algoritma

import (
	"encoding/json"
	"math/rand"
	"reflect"
	"sort"
	"strings"
	"testing"
)

func TestAnimasiMerge_EmpatAngka24Langkah(t *testing.T) {
	ls := HitungAnimasiMerge([]int{19, 2, 5, 99}, "naik")
	harapan := []struct {
		jenis string
		teks  string
	}{
		{JenisMulai, "Merge sort memakai strategi bagi-dan-gabung: bagi array menjadi dua, urutkan tiap bagian, lalu gabungkan keduanya."},
		{JenisBagi, "Bagi indeks 0..3 di m = 1: bagian kiri 0..1, bagian kanan 2..3."},
		{JenisBagi, "Bagi indeks 0..1 di m = 0: bagian kiri 0..0, bagian kanan 1..1."},
		{JenisGabungMulai, "Gabungkan dua bagian terurut: L = [19] dan R = [2]."},
		{JenisBandingkan, "Bandingkan L[0] = 19 dengan R[0] = 2. 2 lebih kecil, ambil dari R."},
		{JenisTulis, "Tulis 2 ke arr[0]."},
		{JenisSalinSisa, "R sudah habis. Salin sisa L: 19 ke arr[1]."},
		{JenisTerurut, "Indeks 0..1 kini terurut: [2, 19]."},
		{JenisBagi, "Bagi indeks 2..3 di m = 2: bagian kiri 2..2, bagian kanan 3..3."},
		{JenisGabungMulai, "Gabungkan dua bagian terurut: L = [5] dan R = [99]."},
		{JenisBandingkan, "Bandingkan L[0] = 5 dengan R[0] = 99. 5 lebih kecil atau sama, ambil dari L."},
		{JenisTulis, "Tulis 5 ke arr[2]."},
		{JenisSalinSisa, "L sudah habis. Salin sisa R: 99 ke arr[3]."},
		{JenisTerurut, "Indeks 2..3 kini terurut: [5, 99]."},
		{JenisGabungMulai, "Gabungkan dua bagian terurut: L = [2, 19] dan R = [5, 99]."},
		{JenisBandingkan, "Bandingkan L[0] = 2 dengan R[0] = 5. 2 lebih kecil atau sama, ambil dari L."},
		{JenisTulis, "Tulis 2 ke arr[0]."},
		{JenisBandingkan, "Bandingkan L[1] = 19 dengan R[0] = 5. 5 lebih kecil, ambil dari R."},
		{JenisTulis, "Tulis 5 ke arr[1]."},
		{JenisBandingkan, "Bandingkan L[1] = 19 dengan R[1] = 99. 19 lebih kecil atau sama, ambil dari L."},
		{JenisTulis, "Tulis 19 ke arr[2]."},
		{JenisSalinSisa, "L sudah habis. Salin sisa R: 99 ke arr[3]."},
		{JenisTerurut, "Indeks 0..3 kini terurut: [2, 5, 19, 99]."},
		{JenisSelesai, "Selesai! Semua elemen sudah terurut naik."},
	}
	if len(ls) != 24 || len(harapan) != 24 {
		t.Fatalf("jumlah langkah = %d, mau 24", len(ls))
	}
	for i, h := range harapan {
		if ls[i].Jenis != h.jenis || ls[i].Penjelasan != h.teks {
			t.Errorf("langkah %d: dapat (%s) %q, mau (%s) %q", i+1, ls[i].Jenis, ls[i].Penjelasan, h.jenis, h.teks)
		}
	}
	// Nomor langkah 10, 11, 15, 18, 20, 24 sama dengan foto contoh dari tim frontend.
	if ls[9].Jenis != JenisGabungMulai || ls[10].Merge.K != 2 || ls[17].Merge.K != 1 || ls[19].Merge.PI != 1 || ls[19].Merge.PJ != 1 {
		t.Errorf("keadaan merge tidak cocok dengan foto contoh")
	}
}

func TestAnimasiMerge_TujuhAngka54Langkah(t *testing.T) {
	ls := HitungAnimasiMerge([]int{27, 38, 43, 3, 9, 82, 10}, "naik")
	if len(ls) != 54 {
		t.Fatalf("jumlah langkah = %d, mau 54", len(ls))
	}
}

func TestAnimasiMerge_LangkahTerakhir(t *testing.T) {
	ls := HitungAnimasiMerge([]int{38, 27, 43, 3, 9, 82, 10}, "naik")
	a := ls[len(ls)-1]
	if a.Jenis != JenisSelesai || !reflect.DeepEqual(a.Susunan, []int{3, 9, 10, 27, 38, 43, 82}) {
		t.Fatalf("langkah akhir salah: %+v", a)
	}
	for i, s := range a.Merge.Status {
		if s != StatusAkhir {
			t.Errorf("status[%d] = %s, mau akhir", i, s)
		}
	}
	if a.Merge.K != -1 {
		t.Errorf("k langkah akhir = %d, mau -1", a.Merge.K)
	}
}

func TestAnimasiMerge_Deterministik(t *testing.T) {
	d := []int{38, 27, 43, 3, 9, 82, 10}
	a, _ := json.Marshal(HitungAnimasiMerge(d, "naik"))
	b, _ := json.Marshal(HitungAnimasiMerge(d, "naik"))
	if string(a) != string(b) {
		t.Fatal("hasil dua kali panggil berbeda")
	}
}

func TestAnimasiMerge_TidakMengubahInput(t *testing.T) {
	d := []int{5, 1, 4, 2}
	HitungAnimasiMerge(d, "naik")
	if !reflect.DeepEqual(d, []int{5, 1, 4, 2}) {
		t.Fatalf("input berubah: %v", d)
	}
}

func TestAnimasiMerge_AngkaKembarAmbilDariKiri(t *testing.T) {
	ls := HitungAnimasiMerge([]int{4, 4}, "naik")
	var ditemukan bool
	for _, l := range ls {
		if l.Jenis == JenisBandingkan {
			ditemukan = true
			if !strings.Contains(l.Penjelasan, "lebih kecil atau sama, ambil dari L") {
				t.Errorf("angka sama harus diambil dari L: %q", l.Penjelasan)
			}
		}
	}
	if !ditemukan {
		t.Fatal("tidak ada langkah bandingkan")
	}
}

// Invarian untuk semua ukuran 2..12 dengan data acak (termasuk angka kembar dan negatif).
func TestAnimasiMerge_InvarianDanTidakPanic(t *testing.T) {
	rng := rand.New(rand.NewSource(7))
	for _, arah := range []string{"naik", "turun"} {
		for n := 0; n <= 12; n++ {
			for ulang := 0; ulang < 200; ulang++ {
				d := make([]int, n)
				for i := range d {
					d[i] = rng.Intn(1999) - 999
					if ulang%3 == 0 {
						d[i] = rng.Intn(4) // banyak kembar
					}
				}
				ls := HitungAnimasiMerge(d, arah)
				if n == 0 {
					if len(ls) != 0 {
						t.Fatal("n=0 harus kosong")
					}
					continue
				}
				urut := append([]int(nil), d...)
				sort.Ints(urut)
				if arah == "turun" {
					sort.Sort(sort.Reverse(sort.IntSlice(urut)))
				}
				akhir := ls[len(ls)-1]
				if !reflect.DeepEqual(akhir.Susunan, urut) {
					t.Fatalf("n=%d arah=%s data=%v: hasil %v, mau %v", n, arah, d, akhir.Susunan, urut)
				}
				if ls[0].Jenis != JenisMulai || akhir.Jenis != JenisSelesai {
					t.Fatal("langkah pertama/terakhir salah")
				}
				for i, l := range ls {
					if len(l.Susunan) != n || len(l.BarisKode) == 0 {
						t.Fatalf("langkah %d: susunan/baris_kode tidak lengkap", i)
					}
					if l.Merge == nil {
						if l.Jenis != JenisMulai {
							t.Fatalf("langkah %d (%s) tanpa merge", i, l.Jenis)
						}
						continue
					}
					m := l.Merge
					if len(m.Status) != n || m.SalinanL == nil || m.SalinanR == nil {
						t.Fatalf("langkah %d: status/L/R tidak benar", i)
					}
					if m.PI < 0 || m.PI > len(m.SalinanL) || m.PJ < 0 || m.PJ > len(m.SalinanR) {
						t.Fatalf("langkah %d: pointer di luar batas pi=%d pj=%d", i, m.PI, m.PJ)
					}
					if m.K < -1 || m.K >= n {
						t.Fatalf("langkah %d: k=%d di luar batas", i, m.K)
					}
				}
				// Tidak ada null di JSON (slice kosong harus []).
				b, _ := json.Marshal(ls)
				if strings.Contains(string(b), "null") {
					t.Fatalf("JSON memuat null: %s", string(b))
				}
			}
		}
	}
}

func TestAnimasiMerge_BarisKode(t *testing.T) {
	baris := map[string][]int{
		JenisMulai: {14}, JenisBagi: {16}, JenisGabungMulai: {19}, JenisSelesai: {21},
	}
	for _, l := range HitungAnimasiMerge([]int{19, 2, 5, 99}, "naik") {
		if w, ok := baris[l.Jenis]; ok && !reflect.DeepEqual(l.BarisKode, w) {
			t.Errorf("%s: baris %v, mau %v", l.Jenis, l.BarisKode, w)
		}
		if l.Jenis == JenisSalinSisa && l.BarisKode[0] != 11 && l.BarisKode[0] != 12 {
			t.Errorf("salin_sisa baris %v", l.BarisKode)
		}
	}
	if len(KodeCMergeAnimasi()) != 21 {
		t.Errorf("kode C harus 21 baris, dapat %d", len(KodeCMergeAnimasi()))
	}
}

