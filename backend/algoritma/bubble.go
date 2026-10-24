package algoritma

import "fmt"

type bubbleSort struct{}

func init() {
	daftarkan("bubble_sort", bubbleSort{})
}

func (bubbleSort) KodeC(arah string) []string {
	pembanding := ">"
	if arah == "turun" {
		pembanding = "<"
	}
	return []string{
		"void bubbleSort(int a[], int n) {",
		"    for (int i = 0; i < n - 1; i++) {",
		"        for (int j = 0; j < n - i - 1; j++) {",
		"            if (a[j] " + pembanding + " a[j + 1]) {",
		"                int tmp = a[j];",
		"                a[j] = a[j + 1];",
		"                a[j + 1] = tmp;",
		"            }",
		"        }",
		"    }",
		"}",
	}
}

func (bubbleSort) HitungLangkah(data []int, arah string) []Langkah {
	a := append([]int(nil), data...)
	n := len(a)
	turun := arah == "turun"
	var hasil []Langkah

	for putaran := 1; putaran < n; putaran++ {
		for j := 0; j < n-putaran; j++ {
			kiri, kanan := a[j], a[j+1]
			perluTukar := kiri > kanan
			if turun {
				perluTukar = kiri < kanan
			}

			l := Langkah{I: j, J: j + 1, Putaran: putaran}
			if perluTukar {
				a[j], a[j+1] = kanan, kiri
				l.Aksi = AksiTukar
				l.BarisKode = []int{4, 5, 6, 7}
				if turun {
					l.Penjelasan = fmt.Sprintf("Putaran %d: bandingkan %d dan %d. %d lebih kecil dari %d dan urutannya turun, jadi kedua kotak ditukar.", putaran, kiri, kanan, kiri, kanan)
				} else {
					l.Penjelasan = fmt.Sprintf("Putaran %d: bandingkan %d dan %d. %d lebih besar dari %d dan urutannya naik, jadi kedua kotak ditukar.", putaran, kiri, kanan, kiri, kanan)
				}
			} else {
				l.Aksi = AksiLewati
				l.BarisKode = []int{4}
				if turun {
					l.Penjelasan = fmt.Sprintf("Putaran %d: bandingkan %d dan %d. %d tidak lebih kecil dari %d, jadi tidak perlu ditukar.", putaran, kiri, kanan, kiri, kanan)
				} else {
					l.Penjelasan = fmt.Sprintf("Putaran %d: bandingkan %d dan %d. %d tidak lebih besar dari %d, jadi tidak perlu ditukar.", putaran, kiri, kanan, kiri, kanan)
				}
			}
			l.Susunan = append([]int(nil), a...)
			hasil = append(hasil, l)
		}
	}
	return hasil
}