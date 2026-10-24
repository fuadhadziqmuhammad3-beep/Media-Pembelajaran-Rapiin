package algoritma

import (
	"math/rand"
	"reflect"
	"sort"
	"testing"
)

func terurut(x []int, turun bool) bool {
	for i := 1; i < len(x); i++ {
		if (!turun && x[i] < x[i-1]) || (turun && x[i] > x[i-1]) {
			return false
		}
	}
	return true
}

func sama(a, b []int) bool {
	x := append([]int(nil), a...)
	y := append([]int(nil), b...)
	sort.Ints(x)
	sort.Ints(y)
	return reflect.DeepEqual(x, y)
}

func TestMergeSort(t *testing.T) {
	m, ok := Cari("merge_sort")
	if !ok {
		t.Fatal("merge_sort tidak terdaftar")
	}
	r := rand.New(rand.NewSource(7))
	for _, arah := range []string{"naik", "turun"} {
		turun := arah == "turun"
		kode := m.KodeC(arah)
		for it := 0; it < 3000; it++ {
			n := 4 + r.Intn(5)
			data := acak(n, r)
			ls := m.HitungLangkah(data, arah)
			if len(ls) == 0 {
				t.Fatal("tidak ada langkah")
			}

			var akhirGabung []int
			putaranTerakhir := 0
			for k, l := range ls {
				if l.Aksi != AksiAmbil || (l.Sisi != SisiKiri && l.Sisi != SisiKanan) {
					t.Fatalf("langkah %d: aksi/sisi salah %q %q", k, l.Aksi, l.Sisi)
				}
				if l.I < 0 || l.I >= len(l.Kiri) || l.J < 0 || l.J >= len(l.Kanan) {
					t.Fatalf("langkah %d: pasangan di luar bagian: i=%d j=%d kiri=%v kanan=%v", k, l.I, l.J, l.Kiri, l.Kanan)
				}
				if !terurut(l.Kiri, turun) || !terurut(l.Kanan, turun) {
					t.Fatalf("langkah %d: bagian belum terurut: %v | %v", k, l.Kiri, l.Kanan)
				}
				// Sisi yang benar adalah elemen terdepan yang lebih kecil (atau besar kalau turun)
				kepalaKiri, kepalaKanan := l.Kiri[l.I], l.Kanan[l.J]
				mestiKiri := kepalaKiri < kepalaKanan
				if turun {
					mestiKiri = kepalaKiri > kepalaKanan
				}
				if mestiKiri != (l.Sisi == SisiKiri) {
					t.Fatalf("langkah %d: sisi salah. kepala %d vs %d, sisi %s", k, kepalaKiri, kepalaKanan, l.Sisi)
				}
				// I dan J harus sesuai jumlah elemen yang sudah diambil dari tiap sisi
				if l.Putaran < putaranTerakhir {
					t.Fatalf("nomor penggabungan mundur")
				}
				if !sama(l.Susunan, data) {
					t.Fatalf("langkah %d: susunan bukan permutasi data: %v vs %v", k, l.Susunan, data)
				}
				if len(l.Hasil) == 0 || !terurut(l.Hasil, turun) {
					t.Fatalf("langkah %d: hasil kosong atau tidak terurut: %v", k, l.Hasil)
				}
				if l.Penjelasan == "" || len(l.BarisKode) == 0 {
					t.Fatal("penjelasan/baris kode kosong")
				}
				for _, b := range l.BarisKode {
					if b < 1 || b > len(kode) {
						t.Fatalf("nomor baris kode %d di luar kode", b)
					}
				}
				putaranTerakhir = l.Putaran
				akhirGabung = l.Susunan
			}

			// Jumlah penggabungan harus n-1 dan hasil akhir terurut
			if putaranTerakhir != n-1 {
				t.Fatalf("n=%d: jumlah penggabungan %d, seharusnya %d", n, putaranTerakhir, n-1)
			}
			if !terurut(akhirGabung, turun) || !sama(akhirGabung, data) {
				t.Fatalf("hasil akhir salah: data=%v hasil=%v", data, akhirGabung)
			}
		}
	}
}

func TestMergeContoh(t *testing.T) {
	m, _ := Cari("merge_sort")
	for _, l := range m.HitungLangkah([]int{5, 1, 3, 12, 10}, "naik") {
		t.Logf("gabung %d: ambil %-5s (i=%d j=%d) kiri=%v kanan=%v hasil=%v susunan=%v", l.Putaran, l.Sisi, l.I, l.J, l.Kiri, l.Kanan, l.Hasil, l.Susunan)
		t.Logf("   %s", l.Penjelasan)
	}
}
