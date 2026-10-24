package handlers

import (
	"encoding/json"
	"errors"
	"net/http"
	"sort"
	"strings"
	"time"
	"unicode"

	"rapiin-backend/algoritma"
	"rapiin-backend/config"
	"rapiin-backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type pasanganResp struct {
	I int `json:"i"`
	J int `json:"j"`
}

// Langkah yang sudah diterima, disimpan di jawaban_user.jawaban_teks sebagai JSON.
type langkahTersimpan struct {
	Aksi string `json:"aksi"`
	I    int    `json:"i"`
	J    int    `json:"j"`
	Sisi string `json:"sisi,omitempty"`
}

type spesialInfo struct {
	Algoritma        string        `json:"algoritma"`
	ArahUrutan       string        `json:"arah_urutan"`
	DataAwal         []int         `json:"data_awal"`
	KodeC            []string      `json:"kode_c"`
	Susunan          []int         `json:"susunan_sekarang"`
	LangkahDiterima  int           `json:"langkah_diterima"`
	TotalLangkah     int           `json:"total_langkah"`
	PasanganSekarang *pasanganResp `json:"pasangan_sekarang"`
	JumlahPetunjuk   int           `json:"jumlah_petunjuk"`
	PoinSekarang     int           `json:"poin_sekarang"`
	Merge            *mergeInfo    `json:"merge,omitempty"`
}

type soalUserResp struct {
	Nomor           int          `json:"nomor"`
	IDSoal          uint         `json:"id_soal"`
	TipeSoal        string       `json:"tipe_soal"`
	Pertanyaan      string       `json:"pertanyaan"`
	Gambar          *string      `json:"gambar"`
	KodeSoal        *string      `json:"kode_soal"`
	JumlahKosong    int          `json:"jumlah_kosong"`
	Status          string       `json:"status"`
	JumlahSalah     int          `json:"jumlah_salah"`
	SisaKesempatan  int          `json:"sisa_kesempatan"`
	JawabanTerakhir []string     `json:"jawaban_terakhir"`
	Spesial         *spesialInfo `json:"spesial,omitempty"`
}

type sesiResp struct {
	ID              uint           `json:"id_sesi_kuis"`
	IDMateri        *uint          `json:"id_materi"`
	Tahap           string         `json:"tahap"`
	Status          string         `json:"status"`
	WaktuMulai      time.Time      `json:"waktu_mulai"`
	WaktuSelesai    *time.Time     `json:"waktu_selesai"`
	TotalWaktuDetik int            `json:"total_waktu_detik"`
	TotalPoint      int            `json:"total_point"`
	JumlahSoal      int            `json:"jumlah_soal"`
	JumlahBenar     int            `json:"jumlah_benar"`
	Soal            []soalUserResp `json:"soal"`
}

type sesiRingkas struct {
	ID           uint       `json:"id_sesi_kuis"`
	Status       string     `json:"status"`
	JumlahSoal   int        `json:"jumlah_soal"`
	JumlahBenar  int        `json:"jumlah_benar"`
	TotalPoint   int        `json:"total_point"`
	WaktuMulai   time.Time  `json:"waktu_mulai"`
	WaktuSelesai *time.Time `json:"waktu_selesai"`
}

func buatSesiRingkas(s models.SesiKuis) sesiRingkas {
	return sesiRingkas{
		ID:           s.ID,
		Status:       s.Status,
		JumlahSoal:   s.JumlahSoal,
		JumlahBenar:  s.JumlahBenar,
		TotalPoint:   s.TotalPoint,
		WaktuMulai:   s.WaktuMulai,
		WaktuSelesai: s.WaktuSelesai,
	}
}

func jumlahKosong(kode *string) int {
	if kode == nil {
		return 0
	}
	unik := map[string]bool{}
	for _, m := range polaKosong.FindAllStringSubmatch(*kode, -1) {
		unik[m[1]] = true
	}
	return len(unik)
}

// Huruf besar-kecil dan semua spasi diabaikan saat mencocokkan jawaban.
func normalisasiJawaban(s string) string {
	var b strings.Builder
	for _, r := range strings.ToLower(s) {
		if !unicode.IsSpace(r) {
			b.WriteRune(r)
		}
	}
	return b.String()
}

func bacaJawabanTeks(teks *string) []string {
	if teks == nil {
		return []string{}
	}
	var hasil []string
	if err := json.Unmarshal([]byte(*teks), &hasil); err != nil || hasil == nil {
		return []string{}
	}
	return hasil
}

func bacaLangkahTersimpan(teks *string) []langkahTersimpan {
	if teks == nil {
		return nil
	}
	var hasil []langkahTersimpan
	if err := json.Unmarshal([]byte(*teks), &hasil); err != nil {
		return nil
	}
	return hasil
}

// Poin Soal Spesial: 100 dikurangi 5 per petunjuk, minimal 0.
func poinSpesial(jumlahPetunjuk int) int {
	p := models.PoinSoalSpesial - models.PoinPerPetunjuk*jumlahPetunjuk
	if p < 0 {
		return 0
	}
	return p
}

// Membaca data awal dan arah urutan soal drag and drop.
func dataDanArah(s models.Soal) ([]int, string, bool) {
	if s.DataAwal == nil {
		return nil, "", false
	}
	var data []int
	if err := json.Unmarshal([]byte(*s.DataAwal), &data); err != nil {
		return nil, "", false
	}
	arah := models.ArahNaik
	if s.ArahUrutan != nil && *s.ArahUrutan != "" {
		arah = *s.ArahUrutan
	}
	return data, arah, true
}

func namaAlgoritmaMateri(materiID *uint) string {
	if materiID == nil {
		return ""
	}
	var nama string
	config.DB.Model(&models.Materi{}).Select("algoritma").Where("id_materi = ?", *materiID).Scan(&nama)
	return nama
}

func buatSpesialInfo(j models.JawabanUser, namaAlgo string) *spesialInfo {
	mesin, ada := algoritma.Cari(namaAlgo)
	data, arah, ok := dataDanArah(j.Soal)
	if !ada || !ok {
		return nil
	}

	langkah := mesin.HitungLangkah(data, arah)
	k := len(bacaLangkahTersimpan(j.JawabanTeks))
	if k > len(langkah) {
		k = len(langkah)
	}

	susunan := data
	if k > 0 {
		susunan = langkah[k-1].Susunan
	}
	info := &spesialInfo{
		Algoritma:       namaAlgo,
		ArahUrutan:      arah,
		DataAwal:        data,
		KodeC:           mesin.KodeC(arah),
		Susunan:         susunan,
		LangkahDiterima: k,
		TotalLangkah:    len(langkah),
		JumlahPetunjuk:  j.JumlahPetunjuk,
		PoinSekarang:    poinSpesial(j.JumlahPetunjuk),
	}
	// Hanya pasangan yang dibandingkan yang dikirim, tanpa keputusannya (tukar atau lewati)
	if j.Status == models.StatusJawabanBelum && k < len(langkah) {
		info.PasanganSekarang = &pasanganResp{I: langkah[k].I, J: langkah[k].J}
		info.Merge = infoGabung(langkah, k)
	}
	return info
}

// Urutan soal mengikuti urutan pembuatan baris jawaban. Untuk kuis dan Soal Spesial,
// baris dibuat berurutan menurut nomor_urut; untuk evaluasi urutannya acak.
func urutkanJawaban(jawaban []models.JawabanUser) {
	sort.Slice(jawaban, func(a, b int) bool { return jawaban[a].ID < jawaban[b].ID })
}

func muatSesiResp(sesi models.SesiKuis) (sesiResp, error) {
	var jawaban []models.JawabanUser
	err := config.DB.Preload("Soal").Where("id_sesi_kuis = ?", sesi.ID).Find(&jawaban).Error
	if err != nil {
		return sesiResp{}, err
	}
	urutkanJawaban(jawaban)

	namaAlgo := namaAlgoritmaMateri(sesi.MateriID)
	daftar := make([]soalUserResp, 0, len(jawaban))
	for i, j := range jawaban {
		sisa := j.Soal.BatasSalah - j.JumlahSalah
		if sisa < 0 || j.Status != models.StatusJawabanBelum {
			sisa = 0
		}
		item := soalUserResp{
			Nomor:           i + 1,
			IDSoal:          j.SoalID,
			TipeSoal:        models.TipeFillBlank,
			Pertanyaan:      j.Soal.Pertanyaan,
			Gambar:          urlGambarSoalPtr(j.Soal.Gambar),
			KodeSoal:        j.Soal.KodeSoal,
			JumlahKosong:    jumlahKosong(j.Soal.KodeSoal),
			Status:          j.Status,
			JumlahSalah:     j.JumlahSalah,
			SisaKesempatan:  sisa,
			JawabanTerakhir: bacaJawabanTeks(j.JawabanTeks),
		}
		if j.Soal.DataAwal != nil {
			item.TipeSoal = models.TipeDragDrop
			item.JawabanTerakhir = []string{}
			item.Spesial = buatSpesialInfo(j, namaAlgo)
		}
		daftar = append(daftar, item)
	}

	return sesiResp{
		ID:              sesi.ID,
		IDMateri:        sesi.MateriID,
		Tahap:           sesi.Tahap,
		Status:          sesi.Status,
		WaktuMulai:      sesi.WaktuMulai,
		WaktuSelesai:    sesi.WaktuSelesai,
		TotalWaktuDetik: sesi.TotalWaktuDetik,
		TotalPoint:      sesi.TotalPoint,
		JumlahSoal:      sesi.JumlahSoal,
		JumlahBenar:     sesi.JumlahBenar,
		Soal:            daftar,
	}, nil
}

func kirimSesi(c *gin.Context, kode int, sesi models.SesiKuis) {
	r, err := muatSesiResp(sesi)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	c.JSON(kode, gin.H{"sesi": r})
}

// Sesi hanya bisa diakses pemiliknya; sesi milik orang lain dijawab 404.
func cariSesiUser(c *gin.Context, userID, id uint) (models.SesiKuis, bool) {
	var s models.SesiKuis
	err := config.DB.Where("id_sesi_kuis = ? AND id_user = ?", id, userID).First(&s).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "sesi tidak ditemukan"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		}
		return s, false
	}
	return s, true
}

// Dipanggil di dalam transaksi. Soal yang belum dijawab benar dianggap gagal.
func selesaikanSesi(tx *gorm.DB, sesi *models.SesiKuis) error {
	err := tx.Model(&models.JawabanUser{}).
		Where("id_sesi_kuis = ? AND status = ?", sesi.ID, models.StatusJawabanBelum).
		Update("status", models.StatusJawabanGagal).Error
	if err != nil {
		return err
	}

	var jumlahBenar int64
	err = tx.Model(&models.JawabanUser{}).
		Where("id_sesi_kuis = ? AND status = ?", sesi.ID, models.StatusJawabanBenar).
		Count(&jumlahBenar).Error
	if err != nil {
		return err
	}

	var totalPoint int
	err = tx.Model(&models.JawabanUser{}).
		Where("id_sesi_kuis = ?", sesi.ID).
		Select("COALESCE(SUM(point_didapat), 0)").
		Scan(&totalPoint).Error
	if err != nil {
		return err
	}

	sekarang := time.Now()
	durasi := int(sekarang.Sub(sesi.WaktuMulai).Seconds())
	err = tx.Model(&models.SesiKuis{}).Where("id_sesi_kuis = ?", sesi.ID).Updates(map[string]interface{}{
		"status":            models.StatusSesiSelesai,
		"waktu_selesai":     sekarang,
		"total_waktu_detik": durasi,
		"jumlah_benar":      int(jumlahBenar),
		"total_point":       totalPoint,
	}).Error
	if err != nil {
		return err
	}
	sesi.Status = models.StatusSesiSelesai
	sesi.WaktuSelesai = &sekarang
	sesi.TotalWaktuDetik = durasi
	sesi.JumlahBenar = int(jumlahBenar)
	sesi.TotalPoint = totalPoint

	// Menandai tahap pada progres materi
	kolom := ""
	switch sesi.Tahap {
	case models.TahapKuis:
		kolom = "kuis_selesai"
	case models.TahapSpesial:
		kolom = "spesial_selesai"
	}
	if kolom == "" || sesi.MateriID == nil {
		return nil
	}

	baru := models.ProgresMateri{UserID: sesi.UserID, MateriID: *sesi.MateriID}
	err = tx.Omit(clause.Associations).Clauses(clause.OnConflict{DoNothing: true}).Create(&baru).Error
	if err != nil {
		return err
	}
	return tx.Model(&models.ProgresMateri{}).
		Where("id_user = ? AND id_materi = ?", sesi.UserID, *sesi.MateriID).
		Updates(map[string]interface{}{kolom: true, "terakhir_dibuka": sekarang}).Error
}

// Membuat sesi baru dan baris jawabannya, atau mengembalikan sesi yang sedang berjalan.
// Baris user dikunci supaya dua permintaan cepat (misalnya klik ganda) tidak membuat dua sesi.
// Nilai kedua bernilai true kalau yang dikembalikan adalah sesi yang sudah berjalan.
func mulaiAtauLanjutkanSesi(userID, materiID uint, tahap string, soal []models.Soal) (models.SesiKuis, bool, error) {
	var sesi models.SesiKuis
	dilanjutkan := false

	err := config.DB.Transaction(func(tx *gorm.DB) error {
		var kunci models.User
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Select("id_user").First(&kunci, userID).Error; err != nil {
			return err
		}

		err := tx.
			Where("id_user = ? AND id_materi = ? AND tahap = ? AND status = ?",
				userID, materiID, tahap, models.StatusSesiBerlangsung).
			Order("id_sesi_kuis DESC").
			First(&sesi).Error
		if err == nil {
			dilanjutkan = true
			return nil
		}
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			return err
		}

		sesi = models.SesiKuis{
			UserID:     userID,
			MateriID:   &materiID,
			Tahap:      tahap,
			WaktuMulai: time.Now(),
			Status:     models.StatusSesiBerlangsung,
			JumlahSoal: len(soal),
		}
		if err := tx.Omit(clause.Associations).Create(&sesi).Error; err != nil {
			return err
		}
		baris := make([]models.JawabanUser, 0, len(soal))
		for _, s := range soal {
			baris = append(baris, models.JawabanUser{
				SesiKuisID: sesi.ID,
				SoalID:     s.ID,
				Status:     models.StatusJawabanBelum,
			})
		}
		return tx.Omit(clause.Associations).Create(&baris).Error
	})
	return sesi, dilanjutkan, err
}