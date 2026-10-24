package algoritma

import (
	"math/rand"
	"sort"
	"testing"
)

func acak(n int, r *rand.Rand) []int {
	seen := map[int]bool{}
	var d []int
	for len(d) < n {
		v := r.Intn(1999) - 999
		if !seen[v] {
			seen[v] = true
			d = append(d, v)
		}
	}
	return d
}

// Mensimulasikan persis cara handler memeriksa: aksi tukar harus punya I<J,
// hasil susunan harus sama dengan menukar I dan J pada susunan sebelumnya,
// dan akhirnya harus terurut.
func TestSemuaMesin(t *testing.T) {
	r := rand.New(rand.NewSource(1))
	for _, nama := range []string{"bubble_sort", "selection_sort", "quick_sort"} {
		m, ok := Cari(nama)
		if !ok {
			t.Fatalf("%s tidak terdaftar", nama)
		}
		for _, arah := range []string{"naik", "turun"} {
			if len(m.KodeC(arah)) == 0 {
				t.Fatal("kode kosong")
			}
			for it := 0; it < 3000; it++ {
				n := 4 + r.Intn(5)
				data := acak(n, r)
				ls := m.HitungLangkah(data, arah)
				if len(ls) == 0 {
					t.Fatalf("%s: tidak ada langkah", nama)
				}
				cur := append([]int(nil), data...)
				for k, l := range ls {
					if l.Aksi != AksiTukar && l.Aksi != AksiLewati {
						t.Fatalf("%s aksi aneh %q", nama, l.Aksi)
					}
					if l.I < 0 || l.J < 0 || l.I >= n || l.J >= n || l.I > l.J {
						t.Fatalf("%s langkah %d: pasangan tidak valid %d,%d", nama, k, l.I, l.J)
					}
					if l.Aksi == AksiTukar {
						if l.I == l.J {
							t.Fatalf("%s tukar dengan diri sendiri", nama)
						}
						cur[l.I], cur[l.J] = cur[l.J], cur[l.I]
					}
					for x := range cur {
						if cur[x] != l.Susunan[x] {
							t.Fatalf("%s %s langkah %d: Susunan tidak cocok dengan hasil aksi %v vs %v", nama, arah, k, cur, l.Susunan)
						}
					}
					if l.Penjelasan == "" || len(l.BarisKode) == 0 {
						t.Fatalf("%s: penjelasan/baris kode kosong", nama)
					}
					for _, b := range l.BarisKode {
						if b < 1 || b > len(m.KodeC(arah)) {
							t.Fatalf("%s: nomor baris kode %d di luar kode", nama, b)
						}
					}
				}
				want := append([]int(nil), data...)
				sort.Ints(want)
				if arah == "turun" {
					for i, j := 0, len(want)-1; i < j; i, j = i+1, j-1 {
						want[i], want[j] = want[j], want[i]
					}
				}
				for x := range want {
					if cur[x] != want[x] {
						t.Fatalf("%s %s: hasil akhir tidak terurut: data=%v hasil=%v", nama, arah, data, cur)
					}
				}
			}
		}
	}
}
