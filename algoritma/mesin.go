package algoritma

const (
	AksiTukar  = "tukar"
	AksiLewati = "lewati"
)

// Langkah adalah satu perbandingan dua kotak berdampingan, lalu kedua kotak
// ditukar ("tukar") atau dibiarkan ("lewati").
type Langkah struct {
	Aksi       string `json:"aksi"`
	I          int    `json:"i"`
	J          int    `json:"j"`
	Putaran    int    `json:"putaran"`
	Penjelasan string `json:"penjelasan"`
	BarisKode  []int  `json:"baris_kode"` // nomor baris Kode C yang disorot (mulai dari 1)
	Susunan    []int  `json:"susunan_sesudah"`
}

type Mesin interface {
	KodeC(arah string) []string
	HitungLangkah(data []int, arah string) []Langkah
}

var terdaftar = map[string]Mesin{}

func daftarkan(nama string, m Mesin) {
	terdaftar[nama] = m
}

// Cari mengembalikan mesin untuk algoritma tertentu, kalau sudah diimplementasikan.
func Cari(nama string) (Mesin, bool) {
	m, ok := terdaftar[nama]
	return m, ok
}