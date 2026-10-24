package algoritma

import "fmt"

type selectionSort struct{}

func init() {
	daftarkan("selection_sort", selectionSort{})
}

func (selectionSort) KodeC(arah string) []string {
	pembanding := "<"
	if arah == "turun" {
		pembanding = ">"
	}
	return []string{
		"void selectionSort(int a[], int n) {",
		"    for (int i = 0; i < n - 1; i++) {",
		"        int idx = i;",
		"        for (int j = i + 1; j < n; j++) {",
		"            if (a[j] " + pembanding + " a[idx]) {",
		"                idx = j;",
		"            }",
		"        }",
		"        if (idx != i) {",
		"            int tmp = a[i];",
		"            a[i] = a[idx];",
		"            a[idx] = tmp;",
		"        }",
		"    }",
		"}",
	}
}

// Satu langkah = satu putaran. Cari kotak terkecil (atau terbesar kalau urutan
// turun) di sisa daftar, lalu tukar ke posisi putaran. Kalau sudah di tempatnya,
// aksinya "lewati" dan pasangannya I == J.
func (selectionSort) HitungLangkah(data []int, arah string) []Langkah {
	a := append([]int(nil), data...)
	n := len(a)
	turun := arah == "turun"
	sebut := "terkecil"
	if turun {
		sebut = "terbesar"
	}
	var hasil []Langkah

	for p := 0; p < n-1; p++ {
		idx := p
		for j := p + 1; j < n; j++ {
			if (!turun && a[j] < a[idx]) || (turun && a[j] > a[idx]) {
				idx = j
			}
		}

		l := Langkah{I: p, J: idx, Putaran: p + 1}
		if idx != p {
			l.Aksi = AksiTukar
			l.BarisKode = []int{4, 5, 6, 9, 10, 11, 12}
			l.Penjelasan = fmt.Sprintf("Putaran %d: nilai %s dari kotak ke-%d sampai ke-%d adalah %d (kotak ke-%d). Tukar dengan kotak ke-%d yang berisi %d.",
				p+1, sebut, p+1, n, a[idx], idx+1, p+1, a[p])
			a[p], a[idx] = a[idx], a[p]
		} else {
			l.Aksi = AksiLewati
			l.BarisKode = []int{4, 5, 9}
			l.Penjelasan = fmt.Sprintf("Putaran %d: nilai %s dari kotak ke-%d sampai ke-%d adalah %d dan sudah berada di kotak ke-%d, jadi tidak perlu ditukar.",
				p+1, sebut, p+1, n, a[p], p+1)
		}
		l.Susunan = append([]int(nil), a...)
		hasil = append(hasil, l)
	}
	return hasil
}
