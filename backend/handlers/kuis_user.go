package handlers

import (
	"encoding/json"
	"errors"
	"net/http"
	"sort"
	"strings"
	"time"
	"unicode/utf8"

	"rapiin-backend/config"
	"rapiin-backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

var errSoalSudahSelesai = errors.New("soal sudah selesai dikerjakan")

type jawabInput struct {
	Jawaban []string `json:"jawaban"`
}

type jawabResp struct {
	Benar          bool   `json:"benar"`
	Status         string `json:"status"`
	JumlahSalah    int    `json:"jumlah_salah"`
	SisaKesempatan int    `json:"sisa_kesempatan"`
	SesiSelesai    bool   `json:"sesi_selesai"`
}

func MulaiKuis(c *gin.Context) {
	userID := c.MustGet("id").(uint)
	idMateri, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	if !materiAda(c, idMateri) {
		return
	}

	progres, err := ambilProgres(userID, idMateri)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	if !progres.AnimasiDibuka {
		c.JSON(http.StatusForbidden, gin.H{"error": "selesaikan tahap Animasi terlebih dahulu"})
		return
	}

	var form models.FormSoal
	err = config.DB.Where("id_materi = ? AND tahap = ?", idMateri, models.TahapKuis).First(&form).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "kuis untuk materi ini belum tersedia"})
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
		c.JSON(http.StatusNotFound, gin.H{"error": "kuis untuk materi ini belum punya soal"})
		return
	}
	sort.Slice(soal, func(a, b int) bool { return soal[a].NomorUrut < soal[b].NomorUrut })

	sesi, dilanjutkan, err := mulaiAtauLanjutkanSesi(userID, idMateri, models.TahapKuis, soal)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal memulai kuis"})
		return
	}
	if dilanjutkan {
		kirimSesi(c, http.StatusOK, sesi)
		return
	}
	kirimSesi(c, http.StatusCreated, sesi)
}

func KuisTerakhir(c *gin.Context) {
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
				userID, idMateri, models.TahapKuis, status).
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

func DetailSesi(c *gin.Context) {
	userID := c.MustGet("id").(uint)
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	sesi, ok := cariSesiUser(c, userID, id)
	if !ok {
		return
	}
	kirimSesi(c, http.StatusOK, sesi)
}

func JawabSoal(c *gin.Context) {
	userID := c.MustGet("id").(uint)
	idSesi, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	idSoal, ok := ambilIDParam(c, "id_soal")
	if !ok {
		return
	}

	var in jawabInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data tidak valid", "detail": err.Error()})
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

	var soal models.Soal
	err := config.DB.Preload("KunciJawaban").First(&soal, idSoal).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "soal tidak ditemukan"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		}
		return
	}

	// Kunci per kotak: nomor kotak -> himpunan jawaban yang diterima (sudah dinormalisasi)
	kunci := map[int]map[string]bool{}
	for _, k := range soal.KunciJawaban {
		if kunci[k.NomorKosong] == nil {
			kunci[k.NomorKosong] = map[string]bool{}
		}
		kunci[k.NomorKosong][normalisasiJawaban(k.IsiJawaban)] = true
	}
	if len(kunci) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "soal ini bukan soal fill the blank"})
		return
	}
	if len(in.Jawaban) != len(kunci) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "jumlah jawaban harus sama dengan jumlah kotak kosong", "jumlah_kosong": len(kunci)})
		return
	}
	for _, j := range in.Jawaban {
		t := strings.TrimSpace(j)
		if t == "" || utf8.RuneCountInString(t) > 255 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "semua kotak harus diisi (maksimal 255 karakter)"})
			return
		}
	}

	benar := true
	for i, j := range in.Jawaban {
		if !kunci[i+1][normalisasiJawaban(j)] {
			benar = false
			break
		}
	}

	var hasil jawabResp
	err = config.DB.Transaction(func(tx *gorm.DB) error {
		// Baris dikunci supaya dua klik cepat tidak menghitung salah dua kali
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

		teks, _ := json.Marshal(in.Jawaban)
		perubahan := map[string]interface{}{
			"jawaban_teks": string(teks),
			"waktu_jawab":  time.Now(),
		}
		status := models.StatusJawabanBelum
		if benar {
			status = models.StatusJawabanBenar
		} else {
			j.JumlahSalah++
			perubahan["jumlah_salah"] = j.JumlahSalah
			if j.JumlahSalah >= soal.BatasSalah {
				status = models.StatusJawabanGagal
			}
		}
		perubahan["status"] = status
		if err := tx.Model(&models.JawabanUser{}).Where("id_jawaban = ?", j.ID).Updates(perubahan).Error; err != nil {
			return err
		}

		// Sesi selesai otomatis kalau tidak ada soal yang masih belum selesai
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

		sisa := soal.BatasSalah - j.JumlahSalah
		if status != models.StatusJawabanBelum || sisa < 0 {
			sisa = 0
		}
		hasil.Benar = benar
		hasil.Status = status
		hasil.JumlahSalah = j.JumlahSalah
		hasil.SisaKesempatan = sisa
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
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyimpan jawaban"})
	}
}

func SelesaiSesi(c *gin.Context) {
	userID := c.MustGet("id").(uint)
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	sesi, ok := cariSesiUser(c, userID, id)
	if !ok {
		return
	}

	if sesi.Status == models.StatusSesiBerlangsung {
		err := config.DB.Transaction(func(tx *gorm.DB) error {
			return selesaikanSesi(tx, &sesi)
		})
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyelesaikan sesi"})
			return
		}
	}
	kirimSesi(c, http.StatusOK, sesi)
}