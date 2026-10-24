package algoritma

import "fmt"

type quickSort struct{}

func init() {
	daftarkan("quick_sort", quickSort{})
}

func (quickSort) KodeC(arah string) []string {
	pembanding := "<="
	if arah == "turun" {
		pembanding = ">="
	}
	return []string{
		"int partisi(int a[], int low, int high) {",
		"    int pivot = a[high];",
		"    int i = low - 1;",
		"    for (int j = low; j < high; j++) {",
		"        if (a[j] " + pembanding + " pivot) {",
		"            i++;",
		"            int tmp = a[i];",
		"            a[i] = a[j];",
		"            a[j] = tmp;",
		"        }",
		"    }",
		"    int tmp = a[i + 1];",
		"    a[i + 1] = a[high];",
		"    a[high] = tmp;",
		"    return i + 1;",
		"}",
		"",
		"void quickSort(int a[], int low, int high) {",
		"    if (low < high) {",
		"        int p = partisi(a, low, high);",
		"        quickSort(a, low, p - 1);",
		"        quickSort(a, p + 1, high);",
		"    }",
		"}",
	}
}

// Quick sort versi Lomuto: pivot = elemen paling kanan di bagian yang sedang
// diproses. Satu langkah = satu perbandingan a[j] dengan pivot, ditambah satu
// langkah terakhir untuk menaruh pivot di tempatnya. Bagian kiri diproses
// lebih dulu, lalu bagian kanan.
func (quickSort) HitungLangkah(data []int, arah string) []Langkah {
	a := append([]int(nil), data...)
	turun := arah == "turun"
	var hasil []Langkah
	putaran := 0

	tambah := func(l Langkah) {
		l.Susunan = append([]int(nil), a...)
		hasil = append(hasil, l)
	}

	var urut func(low, high int)
	urut = func(low, high int) {
		if low >= high {
			return
		}
		putaran++
		pivot := a[high]
		i := low - 1

		for j := low; j < high; j++ {
			masukKiri := a[j] <= pivot
			kata := "lebih kecil dari atau sama dengan"
			if turun {
				masukKiri = a[j] >= pivot
				kata = "lebih besar dari atau sama dengan"
			}
			l := Langkah{Putaran: putaran}
			switch {
			case masukKiri && i+1 != j:
				i++
				l.Aksi = AksiTukar
				l.I, l.J = i, j
				l.BarisKode = []int{4, 5, 6, 7, 8, 9}
				l.Penjelasan = fmt.Sprintf("Pivot = %d (kotak ke-%d). Kotak ke-%d berisi %d, %s pivot, jadi harus masuk ke bagian kiri: tukar dengan kotak ke-%d.",
					pivot, high+1, j+1, a[j], kata, i+1)
				a[i], a[j] = a[j], a[i]
			case masukKiri:
				i++
				l.Aksi = AksiLewati
				l.I, l.J = j, j
				l.BarisKode = []int{4, 5, 6}
				l.Penjelasan = fmt.Sprintf("Pivot = %d (kotak ke-%d). Kotak ke-%d berisi %d, %s pivot dan sudah berada di tempat bagian kiri, jadi tidak perlu ditukar.",
					pivot, high+1, j+1, a[j], kata)
			default:
				l.Aksi = AksiLewati
				l.I, l.J = j, j
				l.BarisKode = []int{4, 5}
				l.Penjelasan = fmt.Sprintf("Pivot = %d (kotak ke-%d). Kotak ke-%d berisi %d, tidak %s pivot, jadi tetap di bagian kanan dan tidak ditukar.",
					pivot, high+1, j+1, a[j], kata)
			}
			tambah(l)
		}

		p := i + 1
		l := Langkah{Putaran: putaran}
		if p != high {
			l.Aksi = AksiTukar
			l.I, l.J = p, high
			l.BarisKode = []int{12, 13, 14, 15}
			l.Penjelasan = fmt.Sprintf("Semua kotak sudah dibandingkan. Taruh pivot %d di tempatnya: tukar kotak ke-%d dengan kotak ke-%d.",
				pivot, p+1, high+1)
			a[p], a[high] = a[high], a[p]
		} else {
			l.Aksi = AksiLewati
			l.I, l.J = p, p
			l.BarisKode = []int{12, 15}
			l.Penjelasan = fmt.Sprintf("Semua kotak sudah dibandingkan. Pivot %d sudah berada di tempatnya (kotak ke-%d), jadi tidak perlu ditukar.",
				pivot, p+1)
		}
		tambah(l)

		urut(low, p-1)
		urut(p+1, high)
	}
	urut(0, len(a)-1)
	return hasil
}
