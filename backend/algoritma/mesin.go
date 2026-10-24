package algoritma

const (
	AksiTukar  = "tukar"
	AksiLewati = "lewati"
	AksiAmbil  = "ambil" // khusus merge sort: ambil elemen terdepan dari bagian kiri atau kanan

	SisiKiri  = "kiri"
	SisiKanan = "kanan"
)

// Langkah adalah satu perbandingan dua kotak berdampingan, lalu kedua kotak
// ditukar ("tukar") atau dibiarkan ("lewati").
// Untuk merge sort, satu langkah adalah membandingkan dua elemen terdepan dari
// bagian kiri dan kanan, lalu mengambil salah satunya ("ambil").
type Langkah struct {
	Aksi       string `json:"aksi"`
	I          int    `json:"i"`
	J          int    `json:"j"`
	Putaran    int    `json:"putaran"`
	Penjelasan string `json:"penjelasan"`
	BarisKode  []int  `json:"baris_kode"` // nomor baris Kode C yang disorot (mulai dari 1)
	Susunan    []int  `json:"susunan_sesudah"`

	// Khusus merge sort (kosong untuk algoritma lain). Pada merge sort, Putaran adalah
	// nomor penggabungan, I adalah posisi elemen terdepan di Kiri, dan J di Kanan.
	Sisi  string `json:"sisi,omitempty"`  // sisi yang harus diambil: "kiri" atau "kanan"
	Kiri  []int  `json:"kiri,omitempty"`  // isi bagian kiri pada penggabungan ini
	Kanan []int  `json:"kanan,omitempty"` // isi bagian kanan pada penggabungan ini
	Hasil []int  `json:"hasil,omitempty"` // hasil gabungan sesudah langkah ini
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
