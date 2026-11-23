package algoritma

import (
	"fmt"
	"strings"
)

// Animasi merge sort langkah demi langkah.
//
// Semua langkah dihitung penuh di sini sejak array diterima (deterministik, tanpa
// keadaan tersembunyi), sehingga frontend cukup membaca langkah[n] untuk maju,
// mundur, pause/play, dan geser slider.
//
// File ini berdiri sendiri: tidak mengubah Langkah, Mesin, maupun HitungLangkah
// milik merge.go (yang dipakai Soal Spesial).

// Jenis langkah animasi merge sort.
const (
	JenisMulai       = "mulai"
	JenisBagi        = "bagi"
	JenisGabungMulai = "gabung_mulai"
	JenisBandingkan  = "bandingkan"
	JenisTulis       = "tulis"
	JenisSalinSisa   = "salin_sisa"
	JenisTerurut     = "terurut"
	JenisSelesai     = "selesai"
)

// Status satu kotak pada array.
const (
	StatusPudar   = "pudar"
	StatusAktif   = "aktif"
	StatusBanding = "banding"
	StatusDitulis = "ditulis"
	StatusTerurut = "terurut"
	StatusAkhir   = "akhir"
)

// InfoMerge adalah keadaan penggabungan pada satu langkah animasi.
type InfoMerge struct {
	BatasKiri  int      `json:"l"`
	Tengah     int      `json:"m"`
	BatasKanan int      `json:"r"`
	SalinanL   []int    `json:"L"`
	SalinanR   []int    `json:"R"`
	PI         int      `json:"pi"` // jumlah elemen L yang sudah terpakai
	PJ         int      `json:"pj"` // jumlah elemen R yang sudah terpakai
	K          int      `json:"k"`  // indeks arr yang akan/sedang ditulis, -1 bila tidak ada
	Status     []string `json:"status"`
}

// LangkahAnimasi adalah satu langkah animasi merge sort. Field i, j, susunan_sesudah,
// baris_kode, dan penjelasan sama dengan Langkah milik algoritma lain.
type LangkahAnimasi struct {
	Jenis      string     `json:"jenis"`
	I          int        `json:"i"`
	J          int        `json:"j"`
	Susunan    []int      `json:"susunan_sesudah"`
	BarisKode  []int      `json:"baris_kode"`
	Penjelasan string     `json:"penjelasan"`
	Merge      *InfoMerge `json:"merge,omitempty"`
}

// KodeCMergeAnimasi adalah kode C (21 baris) yang disorot lewat baris_kode.
func KodeCMergeAnimasi() []string {
	return []string{
		"void merge(int arr[], int l, int m, int r) {",
		"  int n1 = m - l + 1, n2 = r - m;",
		"  int L[n1], R[n2];",
		"  for (int i = 0; i < n1; i++) L[i] = arr[l + i];",
		"  for (int j = 0; j < n2; j++) R[j] = arr[m + 1 + j];",
		"  int i = 0, j = 0, k = l;",
		"  while (i < n1 && j < n2) {",
		"    if (L[i] <= R[j]) arr[k++] = L[i++];",
		"    else arr[k++] = R[j++];",
		"  }",
		"  while (i < n1) arr[k++] = L[i++];",
		"  while (j < n2) arr[k++] = R[j++];",
		"}",
		"void mergeSort(int arr[], int l, int r) {",
		"  if (l < r) {",
		"    int m = l + (r - l) / 2;",
		"    mergeSort(arr, l, m);",
		"    mergeSort(arr, m + 1, r);",
		"    merge(arr, l, m, r);",
		"  }",
		"}",
	}
}

func animDaftarAngka(a []int) string {
	s := make([]string, len(a))
	for i, v := range a {
		s[i] = fmt.Sprint(v)
	}
	return strings.Join(s, ", ")
}

func animSalinAngka(a []int) []int {
	return append([]int{}, a...) // selalu slice (bukan nil), supaya JSON memberi [] bukan null
}

// perekam menyimpan keadaan selama simulasi berjalan.
type perekam struct {
	arr           []int
	turun         bool
	selesaiGabung []bool // true untuk indeks yang pernah selesai digabung
	hasil         []LangkahAnimasi
}

// statusDasar: aktif di dalam l..r, terurut di luar rentang yang sudah pernah selesai digabung, selain itu pudar.
func (p *perekam) statusDasar(l, r int) []string {
	st := make([]string, len(p.arr))
	for i := range st {
		switch {
		case i >= l && i <= r:
			st[i] = StatusAktif
		case p.selesaiGabung[i]:
			st[i] = StatusTerurut
		default:
			st[i] = StatusPudar
		}
	}
	return st
}

func (p *perekam) tambah(jenis string, l, r int, baris []int, teks string, info *InfoMerge) {
	p.hasil = append(p.hasil, LangkahAnimasi{
		Jenis:      jenis,
		I:          l,
		J:          r,
		Susunan:    animSalinAngka(p.arr),
		BarisKode:  baris,
		Penjelasan: teks,
		Merge:      info,
	})
}

func (p *perekam) info(l, m, r int, L, R []int, pi, pj, k int, status []string) *InfoMerge {
	return &InfoMerge{
		BatasKiri: l, Tengah: m, BatasKanan: r,
		SalinanL: animSalinAngka(L), SalinanR: animSalinAngka(R),
		PI: pi, PJ: pj, K: k,
		Status: status,
	}
}

// ambilDariKiri: aturan <= menjaga kestabilan (naik); pada urutan turun memakai >=.
func (p *perekam) ambilDariKiri(x, y int) bool {
	if p.turun {
		return x >= y
	}
	return x <= y
}

func (p *perekam) bagi(l, r int) {
	if l >= r {
		return
	}
	m := l + (r-l)/2
	p.tambah(JenisBagi, l, r, []int{16},
		fmt.Sprintf("Bagi indeks %d..%d di m = %d: bagian kiri %d..%d, bagian kanan %d..%d.", l, r, m, l, m, m+1, r),
		p.info(l, m, r, nil, nil, 0, 0, -1, p.statusDasar(l, r)))
	p.bagi(l, m)
	p.bagi(m+1, r)
	p.gabung(l, m, r)
}

func (p *perekam) gabung(l, m, r int) {
	L := animSalinAngka(p.arr[l : m+1])
	R := animSalinAngka(p.arr[m+1 : r+1])
	i, j, k := 0, 0, l

	p.tambah(JenisGabungMulai, l, r, []int{19},
		fmt.Sprintf("Gabungkan dua bagian terurut: L = [%s] dan R = [%s].", animDaftarAngka(L), animDaftarAngka(R)),
		p.info(l, m, r, L, R, 0, 0, k, p.statusDasar(l, r)))

	for i < len(L) && j < len(R) {
		// bandingkan
		st := p.statusDasar(l, r)
		st[l+i] = StatusBanding
		st[m+1+j] = StatusBanding
		x, y := L[i], R[j]
		kiri := p.ambilDariKiri(x, y)
		var teks string
		switch {
		case kiri && !p.turun:
			teks = fmt.Sprintf("Bandingkan L[%d] = %d dengan R[%d] = %d. %d lebih kecil atau sama, ambil dari L.", i, x, j, y, x)
		case !kiri && !p.turun:
			teks = fmt.Sprintf("Bandingkan L[%d] = %d dengan R[%d] = %d. %d lebih kecil, ambil dari R.", i, x, j, y, y)
		case kiri:
			teks = fmt.Sprintf("Bandingkan L[%d] = %d dengan R[%d] = %d. %d lebih besar atau sama, ambil dari L.", i, x, j, y, x)
		default:
			teks = fmt.Sprintf("Bandingkan L[%d] = %d dengan R[%d] = %d. %d lebih besar, ambil dari R.", i, x, j, y, y)
		}
		p.tambah(JenisBandingkan, l, r, []int{8}, teks, p.info(l, m, r, L, R, i, j, k, st))

		// tulis
		var v int
		baris := 8
		if kiri {
			v = x
			i++
		} else {
			v = y
			j++
			baris = 9
		}
		p.arr[k] = v
		st = p.statusDasar(l, r)
		st[k] = StatusDitulis
		p.tambah(JenisTulis, l, r, []int{baris}, fmt.Sprintf("Tulis %d ke arr[%d].", v, k), p.info(l, m, r, L, R, i, j, k, st))
		k++
	}

	for i < len(L) {
		p.arr[k] = L[i]
		i++
		st := p.statusDasar(l, r)
		st[k] = StatusDitulis
		p.tambah(JenisSalinSisa, l, r, []int{11},
			fmt.Sprintf("R sudah habis. Salin sisa L: %d ke arr[%d].", L[i-1], k), p.info(l, m, r, L, R, i, j, k, st))
		k++
	}
	for j < len(R) {
		p.arr[k] = R[j]
		j++
		st := p.statusDasar(l, r)
		st[k] = StatusDitulis
		p.tambah(JenisSalinSisa, l, r, []int{12},
			fmt.Sprintf("L sudah habis. Salin sisa R: %d ke arr[%d].", R[j-1], k), p.info(l, m, r, L, R, i, j, k, st))
		k++
	}

	for x := l; x <= r; x++ {
		p.selesaiGabung[x] = true
	}
	st := make([]string, len(p.arr))
	for x := range st {
		switch {
		case x >= l && x <= r:
			st[x] = StatusTerurut
		case p.selesaiGabung[x]:
			st[x] = StatusTerurut
		default:
			st[x] = StatusPudar
		}
	}
	p.tambah(JenisTerurut, l, r, []int{19},
		fmt.Sprintf("Indeks %d..%d kini terurut: [%s].", l, r, animDaftarAngka(p.arr[l:r+1])),
		p.info(l, m, r, L, R, len(L), len(R), -1, st))
}

// HitungAnimasiMerge menghitung semua langkah animasi merge sort. arah: "naik" (bawaan) atau "turun".
// Tidak panic untuk panjang berapa pun; langkah yang dikembalikan tidak pernah nil.
func HitungAnimasiMerge(data []int, arah string) []LangkahAnimasi {
	p := &perekam{
		arr:           append([]int{}, data...),
		turun:         arah == "turun",
		selesaiGabung: make([]bool, len(data)),
		hasil:         []LangkahAnimasi{},
	}
	n := len(data)
	if n == 0 {
		return p.hasil
	}

	p.tambah(JenisMulai, 0, n-1, []int{14},
		"Merge sort memakai strategi bagi-dan-gabung: bagi array menjadi dua, urutkan tiap bagian, lalu gabungkan keduanya.", nil)
	p.bagi(0, n-1)

	akhir := make([]string, n)
	for i := range akhir {
		akhir[i] = StatusAkhir
	}
	teks := "Selesai! Semua elemen sudah terurut naik."
	if p.turun {
		teks = "Selesai! Semua elemen sudah terurut turun."
	}
	p.tambah(JenisSelesai, 0, n-1, []int{21}, teks, p.info(0, (n-1)/2, n-1, nil, nil, 0, 0, -1, akhir))
	return p.hasil
}

