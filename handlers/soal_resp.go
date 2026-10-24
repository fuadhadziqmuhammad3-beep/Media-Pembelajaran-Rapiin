package handlers

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"rapiin-backend/config"
	"rapiin-backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

const minimalSoalEvaluasiPerMateri = 10

var polaKosong = regexp.MustCompile(`\{\{(\d+)\}\}`)

type kunciResp struct {
	NomorKosong int      `json:"nomor_kosong"`
	Jawaban     []string `json:"jawaban"`
}

type soalAdminResp struct {
	ID         uint        `json:"id_soal"`
	IDForm     uint        `json:"id_form"`
	IDMateri   uint        `json:"id_materi"`
	NomorUrut  int         `json:"nomor_urut"`
	Pertanyaan string      `json:"pertanyaan"`
	Gambar     *string     `json:"gambar"`
	Pembahasan *string     `json:"pembahasan"`
	BatasSalah int         `json:"batas_salah"`
	KodeSoal   *string     `json:"kode_soal"`
	ArahUrutan *string     `json:"arah_urutan"`
	DataAwal   []int       `json:"data_awal,omitempty"`
	Kunci      []kunciResp `json:"kunci,omitempty"`
}

type formResp struct {
	ID            uint         `json:"id_form"`
	IDMateri      *uint        `json:"id_materi"`
	Tahap         string       `json:"tahap"`
	TipeSoal      string       `json:"tipe_soal"`
	JumlahTampil  int          `json:"jumlah_tampil"`
	JumlahSoal    int          `json:"jumlah_soal"`
	TanggalDibuat time.Time    `json:"tanggal_dibuat"`
	Admin         adminRingkas `json:"admin"`
}

type formDetailResp struct {
	formResp
	Soal []soalAdminResp `json:"soal"`
}

func urutkanKunci(db *gorm.DB) *gorm.DB {
	return db.Order("nomor_kosong ASC, id_kunci ASC")
}

func urutkanSoal(db *gorm.DB) *gorm.DB {
	return db.Order("id_materi ASC, nomor_urut ASC, id_soal ASC")
}

func buatSoalAdminResp(s models.Soal) soalAdminResp {
	r := soalAdminResp{
		ID:         s.ID,
		IDForm:     s.FormID,
		IDMateri:   s.MateriID,
		NomorUrut:  s.NomorUrut,
		Pertanyaan: s.Pertanyaan,
		Gambar:     urlGambarSoalPtr(s.Gambar),
		Pembahasan: s.Pembahasan,
		BatasSalah: s.BatasSalah,
		KodeSoal:   s.KodeSoal,
		ArahUrutan: s.ArahUrutan,
	}
	if s.DataAwal != nil {
		var data []int
		if err := json.Unmarshal([]byte(*s.DataAwal), &data); err == nil {
			r.DataAwal = data
		}
	}

	// Kelompokkan baris kunci per nomor kotak kosong
	indeks := map[int]int{}
	for _, k := range s.KunciJawaban {
		i, ada := indeks[k.NomorKosong]
		if !ada {
			r.Kunci = append(r.Kunci, kunciResp{NomorKosong: k.NomorKosong})
			i = len(r.Kunci) - 1
			indeks[k.NomorKosong] = i
		}
		r.Kunci[i].Jawaban = append(r.Kunci[i].Jawaban, k.IsiJawaban)
	}
	return r
}

func buatFormResp(f models.FormSoal, jumlahSoal int) formResp {
	return formResp{
		ID:            f.ID,
		IDMateri:      f.MateriID,
		Tahap:         f.Tahap,
		TipeSoal:      f.TipeSoal,
		JumlahTampil:  f.JumlahTampil,
		JumlahSoal:    jumlahSoal,
		TanggalDibuat: f.TanggalDibuat,
		Admin:         adminRingkas{ID: f.Admin.ID, Nama: f.Admin.Nama},
	}
}

func buatFormDetailResp(f models.FormSoal, soal []models.Soal) formDetailResp {
	daftar := make([]soalAdminResp, 0, len(soal))
	for _, s := range soal {
		daftar = append(daftar, buatSoalAdminResp(s))
	}
	return formDetailResp{formResp: buatFormResp(f, len(soal)), Soal: daftar}
}

// Mengirim respons 404 atau 500 sendiri kalau gagal.
func cariForm(c *gin.Context, id uint) (models.FormSoal, bool) {
	var f models.FormSoal
	err := config.DB.Preload("Admin", pilihKolomAdmin).First(&f, id).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "form tidak ditemukan"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		}
		return f, false
	}
	return f, true
}

// Mengembalikan soal (beserta kuncinya) dan form induknya.
func cariSoal(c *gin.Context, id uint) (models.Soal, models.FormSoal, bool) {
	var s models.Soal
	var f models.FormSoal
	err := config.DB.Preload("KunciJawaban", urutkanKunci).First(&s, id).Error
	if err == nil {
		err = config.DB.First(&f, s.FormID).Error
	}
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "soal tidak ditemukan"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		}
		return s, f, false
	}
	return s, f, true
}

func hitungSoalPerForm(ids []uint) (map[uint]int, error) {
	hasil := map[uint]int{}
	if len(ids) == 0 {
		return hasil, nil
	}
	var baris []struct {
		FormID uint `gorm:"column:id_form"`
		Jumlah int  `gorm:"column:jumlah"`
	}
	err := config.DB.Model(&models.Soal{}).
		Select("id_form, COUNT(*) AS jumlah").
		Where("id_form IN ?", ids).
		Group("id_form").
		Scan(&baris).Error
	if err != nil {
		return nil, err
	}
	for _, b := range baris {
		hasil[b.FormID] = b.Jumlah
	}
	return hasil, nil
}

// ---------- Validasi isi soal ----------

type kunciInput struct {
	NomorKosong int      `json:"nomor_kosong"`
	Jawaban     []string `json:"jawaban"`
}

type soalInput struct {
	IDMateri   uint    `json:"id_materi"` // hanya dipakai untuk soal di form Evaluasi
	NomorUrut  *int    `json:"nomor_urut"`
	Pertanyaan string  `json:"pertanyaan"`
	Pembahasan *string `json:"pembahasan"`
	BatasSalah *int    `json:"batas_salah"`

	// fill_blank
	KodeSoal *string      `json:"kode_soal"`
	Kunci    []kunciInput `json:"kunci"`

	// drag_drop
	ArahUrutan *string `json:"arah_urutan"`
	DataAwal   []int   `json:"data_awal"`
}

type soalSiap struct {
	Pertanyaan string
	Pembahasan *string
	BatasSalah int
	KodeSoal   *string
	ArahUrutan *string
	DataAwal   *string
	Kunci      []models.KunciJawaban // SoalID diisi saat menyimpan
}

func bersihkanOpsional(p *string) *string {
	if p == nil {
		return nil
	}
	s := strings.TrimSpace(*p)
	if s == "" {
		return nil
	}
	return &s
}

// Mengembalikan data yang sudah bersih, atau pesan kesalahan (kosong kalau valid).
func validasiSoal(tipe string, in *soalInput) (soalSiap, string) {
	var s soalSiap

	s.Pertanyaan = strings.TrimSpace(in.Pertanyaan)
	if s.Pertanyaan == "" {
		return s, "pertanyaan tidak boleh kosong"
	}
	s.Pembahasan = bersihkanOpsional(in.Pembahasan)

	s.BatasSalah = 3
	if in.BatasSalah != nil {
		if *in.BatasSalah < 1 || *in.BatasSalah > 10 {
			return s, "batas_salah harus antara 1 dan 10"
		}
		s.BatasSalah = *in.BatasSalah
	}

	var pesan string
	switch tipe {
	case models.TipeFillBlank:
		pesan = validasiFillBlank(in, &s)
	case models.TipeDragDrop:
		pesan = validasiDragDrop(in, &s)
	default:
		pesan = "tipe soal tidak dikenal"
	}
	return s, pesan
}

func validasiFillBlank(in *soalInput, s *soalSiap) string {
	if in.ArahUrutan != nil || len(in.DataAwal) > 0 {
		return "soal fill_blank tidak memakai arah_urutan atau data_awal"
	}
	if in.KodeSoal == nil || strings.TrimSpace(*in.KodeSoal) == "" {
		return "kode_soal wajib diisi untuk soal fill_blank"
	}
	// Indentasi baris pertama dipertahankan, hanya baris kosong di awal dan akhir yang dibuang
	kode := strings.TrimRight(strings.TrimLeft(*in.KodeSoal, "\r\n"), " \t\r\n")

	cocok := polaKosong.FindAllStringSubmatch(kode, -1)
	if len(cocok) == 0 {
		return "kode_soal harus memuat minimal satu kotak kosong seperti {{1}}"
	}
	ada := map[int]bool{}
	for _, m := range cocok {
		n, err := strconv.Atoi(m[1])
		if err != nil || n < 1 || n > 20 || m[1] != strconv.Itoa(n) {
			return "nomor kotak kosong harus berupa angka 1 sampai 20 tanpa awalan nol"
		}
		if ada[n] {
			return fmt.Sprintf("kotak kosong {{%d}} muncul lebih dari sekali", n)
		}
		ada[n] = true
	}
	for i := 1; i <= len(ada); i++ {
		if !ada[i] {
			return fmt.Sprintf("nomor kotak kosong harus berurutan dari 1, belum ada {{%d}}", i)
		}
	}

	if len(in.Kunci) == 0 {
		return "kunci jawaban wajib diisi"
	}
	punya := map[int]bool{}
	for _, k := range in.Kunci {
		if !ada[k.NomorKosong] {
			return fmt.Sprintf("kunci untuk kotak %d tidak ada di kode_soal", k.NomorKosong)
		}
		if len(k.Jawaban) == 0 || len(k.Jawaban) > 10 {
			return fmt.Sprintf("kotak %d harus punya 1 sampai 10 jawaban yang diterima", k.NomorKosong)
		}
		for _, j := range k.Jawaban {
			j = strings.TrimSpace(j)
			if j == "" || utf8.RuneCountInString(j) > 255 {
				return fmt.Sprintf("jawaban kotak %d tidak boleh kosong dan maksimal 255 karakter", k.NomorKosong)
			}
			s.Kunci = append(s.Kunci, models.KunciJawaban{NomorKosong: k.NomorKosong, IsiJawaban: j})
		}
		punya[k.NomorKosong] = true
	}
	for i := 1; i <= len(ada); i++ {
		if !punya[i] {
			return fmt.Sprintf("kotak %d belum punya kunci jawaban", i)
		}
	}

	s.KodeSoal = &kode
	return ""
}

func validasiDragDrop(in *soalInput, s *soalSiap) string {
	if in.KodeSoal != nil || len(in.Kunci) > 0 {
		return "soal drag_drop tidak memakai kode_soal atau kunci"
	}

	arah := models.ArahNaik
	if in.ArahUrutan != nil {
		arah = strings.TrimSpace(*in.ArahUrutan)
	}
	if arah != models.ArahNaik && arah != models.ArahTurun {
		return "arah_urutan harus 'naik' atau 'turun'"
	}

	data := in.DataAwal
	if len(data) < 4 || len(data) > 8 {
		return "data_awal harus berisi 4 sampai 8 angka"
	}
	unik := map[int]bool{}
	for _, v := range data {
		if v < -999 || v > 999 {
			return "angka pada data_awal harus antara -999 dan 999"
		}
		if unik[v] {
			return "angka pada data_awal tidak boleh kembar"
		}
		unik[v] = true
	}

	sudahUrut := true
	for i := 1; i < len(data); i++ {
		if (arah == models.ArahNaik && data[i] < data[i-1]) || (arah == models.ArahTurun && data[i] > data[i-1]) {
			sudahUrut = false
			break
		}
	}
	if sudahUrut {
		return "data_awal sudah terurut, soal tidak akan punya langkah"
	}

	b, err := json.Marshal(data)
	if err != nil {
		return "data_awal tidak valid"
	}
	teks := string(b)
	s.DataAwal = &teks
	s.ArahUrutan = &arah
	return ""
}