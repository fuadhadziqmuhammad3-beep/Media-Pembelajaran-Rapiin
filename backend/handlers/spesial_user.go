package handlers

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"sort"
	"strings"
	"time"

	"rapiin-backend/algoritma"
	"rapiin-backend/config"
	"rapiin-backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type langkahInput struct {
	Aksi string `json:"aksi"`
	I    *int   `json:"i"`
	J    *int   `json:"j"`
	Sisi string `json:"sisi"`
}

type langkahResp struct {
	Diterima       bool          `json:"diterima"`
	Status         string        `json:"status"`
	JumlahSalah    int           `json:"jumlah_salah"`
	SisaKesempatan int           `json:"sisa_kesempatan"`
	Penjelasan     string        `json:"penjelasan"`
	Susunan        []int         `json:"susunan_sekarang"`
	Pasangan       *pasanganResp `json:"pasangan_sekarang"`
	PointDidapat   int           `json:"point_didapat"`
	SesiSelesai    bool          `json:"sesi_selesai"`
	Merge          *mergeInfo    `json:"merge,omitempty"`
}

type simulasiInput struct {
	Data []int  `json:"data"`
	Arah string `json:"arah"`
}

func MulaiSpesial(c *gin.Context) {
	userID := c.MustGet("id").(uint)
	idMateri, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}

	var materi models.Materi
	err := config.DB.Select("id_materi", "algoritma").First(&materi, idMateri).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "materi tidak ditemukan"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		}
		return
	}

	progres, err := ambilProgres(userID, idMateri)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	if !progres.KuisSelesai {
		c.JSON(http.StatusForbidden, gin.H{"error": "selesaikan tahap Kuis terlebih dahulu"})
		return
	}

	if _, ada := algoritma.Cari(materi.Algoritma); !ada {
		c.JSON(http.StatusNotImplemented, gin.H{"error": "Soal Spesial untuk algoritma ini belum tersedia"})
		return
	}

	var form models.FormSoal
	err = config.DB.Where("id_materi = ? AND tahap = ?", idMateri, models.TahapSpesial).First(&form).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Soal Spesial untuk materi ini belum tersedia"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		}
		return
	}

	var soal []models.Soal
	err = config.DB.Where("id_form = ?", form.ID).Order("RAND()").Limit(form.JumlahTampil).Find(&soal).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	if len(soal) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Soal Spesial untuk materi ini belum punya soal"})
		return
	}
	sort.Slice(soal, func(a, b int) bool { return soal[a].NomorUrut < soal[b].NomorUrut })

	sesi, dilanjutkan, err := mulaiAtauLanjutkanSesi(userID, idMateri, models.TahapSpesial, soal)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal memulai Soal Spesial"})
		return
	}
	if dilanjutkan {
		kirimSesi(c, http.StatusOK, sesi)
		return
	}
	kirimSesi(c, http.StatusCreated, sesi)
}

func SpesialTerakhir(c *gin.Context) {
	userID := c.MustGet("id").(uint)
	idMateri, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	if !materiAda(c, idMateri) {
		return
	}

	ambil := func(status string) (*sesiRingkas, error) {
		var s models.SesiKuis
		err := config.DB.
			Where("id_user = ? AND id_materi = ? AND tahap = ? AND status = ?",
				userID, idMateri, models.TahapSpesial, status).
			Order("id_sesi_kuis DESC").
			First(&s).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		if err != nil {
			return nil, err
		}
		r := buatSesiRingkas(s)
		return &r, nil
	}

	berlangsung, err := ambil(models.StatusSesiBerlangsung)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	selesai, err := ambil(models.StatusSesiSelesai)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"berlangsung": berlangsung, "terakhir_selesai": selesai})
}

// Memuat soal drag and drop dan mesin algoritmanya. Mengirim respons sendiri kalau gagal.
func siapkanSoalSpesial(c *gin.Context, sesi models.SesiKuis, idSoal uint) (models.Soal, algoritma.Mesin, []int, string, bool) {
	var soal models.Soal
	err := config.DB.First(&soal, idSoal).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "soal tidak ditemukan"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		}
		return soal, nil, nil, "", false
	}

	data, arah, ok := dataDanArah(soal)
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "soal ini bukan soal drag and drop"})
		return soal, nil, nil, "", false
	}

	mesin, ada := algoritma.Cari(namaAlgoritmaMateri(sesi.MateriID))
	if !ada {
		c.JSON(http.StatusNotImplemented, gin.H{"error": "Soal Spesial untuk algoritma ini belum tersedia"})
		return soal, nil, nil, "", false
	}
	return soal, mesin, data, arah, true
}

func penjelasanSalah(aksi string, kiri, kanan int, harapan algoritma.Langkah) string {
	if aksi == algoritma.AksiTukar && harapan.Aksi == algoritma.AksiTukar && (kiri != harapan.I || kanan != harapan.J) {
		if harapan.J == harapan.I+1 {
			return fmt.Sprintf("Belum tepat. Yang sedang dibandingkan adalah kotak ke-%d dan ke-%d, dan hanya dua kotak berdampingan itu yang boleh diproses sekarang. %s",
				harapan.I+1, harapan.J+1, harapan.Penjelasan)
		}
		return fmt.Sprintf("Belum tepat. Kotak yang harus ditukar sekarang adalah kotak ke-%d dan ke-%d. %s",
			harapan.I+1, harapan.J+1, harapan.Penjelasan)
	}
	return "Belum tepat. " + harapan.Penjelasan
}

func LangkahSpesial(c *gin.Context) {
	userID := c.MustGet("id").(uint)
	idSesi, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	idSoal, ok := ambilIDParam(c, "id_soal")
	if !ok {
		return
	}

	var in langkahInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data tidak valid", "detail": err.Error()})
		return
	}
	in.Aksi = strings.TrimSpace(in.Aksi)
	if in.Aksi != algoritma.AksiTukar && in.Aksi != algoritma.AksiLewati && in.Aksi != algoritma.AksiAmbil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "aksi harus 'tukar', 'lewati', atau 'ambil'"})
		return
	}
	in.Sisi = strings.TrimSpace(in.Sisi)
	if in.Aksi == algoritma.AksiAmbil && in.Sisi != algoritma.SisiKiri && in.Sisi != algoritma.SisiKanan {
		c.JSON(http.StatusBadRequest, gin.H{"error": "sisi harus 'kiri' atau 'kanan' untuk aksi ambil"})
		return
	}

	sesi, ok := cariSesiUser(c, userID, idSesi)
	if !ok {
		return
	}
	if sesi.Status != models.StatusSesiBerlangsung {
		c.JSON(http.StatusConflict, gin.H{"error": "sesi sudah selesai"})
		return
	}
	if sesi.Tahap != models.TahapSpesial {
		c.JSON(http.StatusBadRequest, gin.H{"error": "sesi ini bukan sesi Soal Spesial"})
		return
	}

	soal, mesin, data, arah, ok := siapkanSoalSpesial(c, sesi, idSoal)
	if !ok {
		return
	}
	langkah := mesin.HitungLangkah(data, arah)

	// Untuk aksi tukar: dua posisi harus valid. Urutan i dan j tidak penting.
	var kiri, kanan int
	if in.Aksi == algoritma.AksiTukar {
		if in.I == nil || in.J == nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "i dan j wajib diisi untuk aksi tukar"})
			return
		}
		if *in.I < 0 || *in.I >= len(data) || *in.J < 0 || *in.J >= len(data) || *in.I == *in.J {
			c.JSON(http.StatusBadRequest, gin.H{"error": "posisi kotak tidak valid"})
			return
		}
		kiri, kanan = *in.I, *in.J
		if kiri > kanan {
			kiri, kanan = kanan, kiri
		}
	}

	var hasil langkahResp
	err := config.DB.Transaction(func(tx *gorm.DB) error {
		// Baris dikunci supaya dua aksi cepat tidak menghitung salah dua kali
		var j models.JawabanUser
		err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).
			Where("id_sesi_kuis = ? AND id_soal = ?", sesi.ID, soal.ID).
			First(&j).Error
		if err != nil {
			return err
		}
		if j.Status != models.StatusJawabanBelum {
			return errSoalSudahSelesai
		}

		diterima := bacaLangkahTersimpan(j.JawabanTeks)
		k := len(diterima)
		if k >= len(langkah) {
			return errSoalSudahSelesai
		}
		harapan := langkah[k]

		benar := in.Aksi == harapan.Aksi
		if benar {
			switch in.Aksi {
			case algoritma.AksiTukar:
				benar = kiri == harapan.I && kanan == harapan.J
			case algoritma.AksiAmbil:
				benar = in.Sisi == harapan.Sisi
			}
		}

		perubahan := map[string]interface{}{"waktu_jawab": time.Now()}
		status := models.StatusJawabanBelum
		point := 0

		if benar {
			diterima = append(diterima, langkahTersimpan{Aksi: harapan.Aksi, I: harapan.I, J: harapan.J, Sisi: harapan.Sisi})
			k++
			teks, _ := json.Marshal(diterima)
			perubahan["jawaban_teks"] = string(teks)
			hasil.Penjelasan = harapan.Penjelasan
			if k == len(langkah) {
				status = models.StatusJawabanBenar
				point = poinSpesial(j.JumlahPetunjuk)
				perubahan["point_didapat"] = point
			}
		} else {
			j.JumlahSalah++
			perubahan["jumlah_salah"] = j.JumlahSalah
			if j.JumlahSalah >= soal.BatasSalah {
				status = models.StatusJawabanGagal
			}
			hasil.Penjelasan = penjelasanSalah(in.Aksi, kiri, kanan, harapan)
		}
		perubahan["status"] = status
		if err := tx.Model(&models.JawabanUser{}).Where("id_jawaban = ?", j.ID).Updates(perubahan).Error; err != nil {
			return err
		}

		// Sesi selesai otomatis kalau tidak ada soal yang masih berjalan
		var masihBelum int64
		err = tx.Model(&models.JawabanUser{}).
			Where("id_sesi_kuis = ? AND status = ?", sesi.ID, models.StatusJawabanBelum).
			Count(&masihBelum).Error
		if err != nil {
			return err
		}
		if masihBelum == 0 {
			if err := selesaikanSesi(tx, &sesi); err != nil {
				return err
			}
			hasil.SesiSelesai = true
		}

		susunan := data
		if k > 0 {
			susunan = langkah[k-1].Susunan
		}

		var berikutnya *pasanganResp
		if status == models.StatusJawabanBelum {
			hasil.Merge = infoGabung(langkah, k)
		}

		if status == models.StatusJawabanBelum && k < len(langkah) {
			berikutnya = &pasanganResp{I: langkah[k].I, J: langkah[k].J}
		}
		sisa := soal.BatasSalah - j.JumlahSalah
		if status != models.StatusJawabanBelum || sisa < 0 {
			sisa = 0
		}

		hasil.Diterima = benar
		hasil.Status = status
		hasil.JumlahSalah = j.JumlahSalah
		hasil.SisaKesempatan = sisa
		hasil.Susunan = susunan
		hasil.Pasangan = berikutnya
		hasil.PointDidapat = point
		return nil
	})

	switch {
	case err == nil:
		c.JSON(http.StatusOK, gin.H{"hasil": hasil})
	case errors.Is(err, errSoalSudahSelesai):
		c.JSON(http.StatusConflict, gin.H{"error": "soal ini sudah selesai dikerjakan"})
	case errors.Is(err, gorm.ErrRecordNotFound):
		c.JSON(http.StatusNotFound, gin.H{"error": "soal ini bukan bagian dari sesi"})
	default:
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyimpan langkah"})
	}
}

func PetunjukSpesial(c *gin.Context) {
	userID := c.MustGet("id").(uint)
	idSesi, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	idSoal, ok := ambilIDParam(c, "id_soal")
	if !ok {
		return
	}

	sesi, ok := cariSesiUser(c, userID, idSesi)
	if !ok {
		return
	}
	if sesi.Status != models.StatusSesiBerlangsung {
		c.JSON(http.StatusConflict, gin.H{"error": "sesi sudah selesai"})
		return
	}
	if sesi.Tahap != models.TahapSpesial {
		c.JSON(http.StatusBadRequest, gin.H{"error": "sesi ini bukan sesi Soal Spesial"})
		return
	}

	soal, mesin, data, arah, ok := siapkanSoalSpesial(c, sesi, idSoal)
	if !ok {
		return
	}
	langkah := mesin.HitungLangkah(data, arah)

	var hasil gin.H
	err := config.DB.Transaction(func(tx *gorm.DB) error {
		var j models.JawabanUser
		err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).
			Where("id_sesi_kuis = ? AND id_soal = ?", sesi.ID, soal.ID).
			First(&j).Error
		if err != nil {
			return err
		}
		if j.Status != models.StatusJawabanBelum {
			return errSoalSudahSelesai
		}

		k := len(bacaLangkahTersimpan(j.JawabanTeks))
		if k >= len(langkah) {
			return errSoalSudahSelesai
		}
		harapan := langkah[k]

		j.JumlahPetunjuk++
		err = tx.Model(&models.JawabanUser{}).Where("id_jawaban = ?", j.ID).
			Update("jumlah_petunjuk", j.JumlahPetunjuk).Error
		if err != nil {
			return err
		}

		hasil = gin.H{
			"aksi":            harapan.Aksi,
			"i":               harapan.I,
			"j":               harapan.J,
			"penjelasan":      harapan.Penjelasan,
			"jumlah_petunjuk": j.JumlahPetunjuk,
			"poin_sekarang":   poinSpesial(j.JumlahPetunjuk),
		}
		if harapan.Sisi != "" {
			hasil["sisi"] = harapan.Sisi
		}
		return nil
	})

	switch {
	case err == nil:
		c.JSON(http.StatusOK, gin.H{"petunjuk": hasil})
	case errors.Is(err, errSoalSudahSelesai):
		c.JSON(http.StatusConflict, gin.H{"error": "soal ini sudah selesai dikerjakan"})
	case errors.Is(err, gorm.ErrRecordNotFound):
		c.JSON(http.StatusNotFound, gin.H{"error": "soal ini bukan bagian dari sesi"})
	default:
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal mengambil petunjuk"})
	}
}

// Untuk tab Animasi: user mengetik angka, backend mengembalikan semua langkah.
func SimulasiAlgoritma(c *gin.Context) {
	nama := c.Param("nama")
	if !algoritma.Valid(nama) {
		c.JSON(http.StatusNotFound, gin.H{"error": "algoritma tidak dikenal"})
		return
	}
	mesin, ada := algoritma.Cari(nama)
	if !ada {
		c.JSON(http.StatusNotImplemented, gin.H{"error": "animasi untuk algoritma ini belum tersedia"})
		return
	}

	var in simulasiInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data tidak valid", "detail": err.Error()})
		return
	}
	arah := strings.TrimSpace(in.Arah)
	if arah == "" {
		arah = models.ArahNaik
	}
	if arah != models.ArahNaik && arah != models.ArahTurun {
		c.JSON(http.StatusBadRequest, gin.H{"error": "arah harus 'naik' atau 'turun'"})
		return
	}
	if len(in.Data) < 2 || len(in.Data) > 12 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data harus berisi 2 sampai 12 angka"})
		return
	}
	for _, v := range in.Data {
		if v < -999 || v > 999 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "angka harus antara -999 dan 999"})
			return
		}
	}

	langkah := mesin.HitungLangkah(in.Data, arah)

	// Merge sort memakai animasi per tahap (bagi, gabung, bandingkan, tulis, ...).
	if nama == "merge_sort" {
		animasi := algoritma.HitungAnimasiMerge(in.Data, arah)
		c.JSON(http.StatusOK, gin.H{
			"algoritma":      nama,
			"arah_urutan":    arah,
			"data_awal":      in.Data,
			"kode_c":         algoritma.KodeCMergeAnimasi(),
			"jumlah_langkah": len(animasi),
			"langkah":        animasi,
		})
		return
	}
	
	c.JSON(http.StatusOK, gin.H{
		"algoritma":      nama,
		"arah_urutan":    arah,
		"data_awal":      in.Data,
		"kode_c":         mesin.KodeC(arah),
		"jumlah_langkah": len(langkah),
		"langkah":        langkah,
	})
}
