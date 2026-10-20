package algoritma

// Nama algoritma yang didukung. Nanti mesin langkah tiap algoritma
// didaftarkan memakai nama yang sama.
var Daftar = []string{"bubble_sort", "selection_sort", "merge_sort", "quick_sort"}

func Valid(nama string) bool {
	for _, a := range Daftar {
		if a == nama {
			return true
		}
	}
	return false
}