package handlers

import (
	"errors"
	"net/http"
	"time"

	"rapiin-backend/config"
	"rapiin-backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type tahapTerbuka struct {
	Materi  bool `json:"materi"`
	Animasi bool `json:"animasi"`
	Kuis    bool `json:"kuis"`
	Spesial bool `json:"spesial"`
}

type progresResp struct {
	MateriDibaca   bool         `json:"materi_dibaca"`
	AnimasiDibuka  bool         `json:"animasi_dibuka"`
	KuisSelesai    bool         `json:"kuis_selesai"`
	SpesialSelesai bool         `json:"spesial_selesai"`
	TahapSelesai   int          `json:"tahap_selesai"`
	Status         string       `json:"status"` // belum, berjalan, selesai
	Terbuka        tahapTerbuka `json:"terbuka"`
}

type materiBerProgres struct {
	materiResp
	Progres progresResp `json:"progres"`
}

func buatProgresResp(p models.ProgresMateri) progresResp {
	selesai := 0
	for _, b := range []bool{p.MateriDibaca, p.AnimasiDibuka, p.KuisSelesai, p.SpesialSelesai} {
		if b {
			selesai++
		}
	}

	status := "berjalan"
	switch selesai {
	case 0:
		status = "belum"
	case 4:
		status = "selesai"
	}

	return progresResp{
		MateriDibaca:   p.MateriDibaca,
		AnimasiDibuka:  p.AnimasiDibuka,
		KuisSelesai:    p.KuisSelesai,
		SpesialSelesai: p.SpesialSelesai,
		TahapSelesai:   selesai,
		Status:         status,
		Terbuka: tahapTerbuka{
			Materi:  true,
			Animasi: p.MateriDibaca,
			Kuis:    p.AnimasiDibuka,
			Spesial: p.KuisSelesai,
		},
	}
}

// Mengambil catatan progres user untuk satu materi, dan membuatnya kalau belum ada.
func ambilProgres(userID, materiID uint) (models.ProgresMateri, error) {
	baru := models.ProgresMateri{UserID: userID, MateriID: materiID}
	err := config.DB.Omit(clause.Associations).
		Clauses(clause.OnConflict{DoNothing: true}).
		Create(&baru).Error
	if err != nil {
		return baru, err
	}

	var p models.ProgresMateri
	err = config.DB.Where("id_user = ? AND id_materi = ?", userID, materiID).First(&p).Error
	return p, err
}

func DaftarMateri(c *gin.Context) {
	userID := c.MustGet("id").(uint)

	var daftar []models.Materi
	err := config.DB.Preload("Admin", pilihKolomAdmin).Order("urutan ASC, id_materi ASC").Find(&daftar).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	var progres []models.ProgresMateri
	if err := config.DB.Where("id_user = ?", userID).Find(&progres).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	peta := make(map[uint]models.ProgresMateri, len(progres))
	for _, p := range progres {
		peta[p.MateriID] = p
	}

	hasil := make([]materiBerProgres, 0, len(daftar))
	for _, m := range daftar {
		r := buatMateriResp(m)
		r.IsiMateri = "" // daftar tidak perlu isi lengkap
		hasil = append(hasil, materiBerProgres{materiResp: r, Progres: buatProgresResp(peta[m.ID])})
	}
	c.JSON(http.StatusOK, gin.H{"data": hasil})
}

func DetailMateri(c *gin.Context) {
	userID := c.MustGet("id").(uint)
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	m, ok := cariMateri(c, id)
	if !ok {
		return
	}

	var p models.ProgresMateri
	err := config.DB.Where("id_user = ? AND id_materi = ?", userID, id).First(&p).Error
	if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"materi": materiBerProgres{materiResp: buatMateriResp(m), Progres: buatProgresResp(p)}})
}

// Hanya tahap "materi" dan "animasi" yang ditandai manual.
// Kuis dan soal spesial ditandai otomatis saat sesinya selesai.
func TandaiTahap(c *gin.Context) {
	userID := c.MustGet("id").(uint)
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	if !materiAda(c, id) {
		return
	}

	tahap := c.Param("tahap")
	if tahap != "materi" && tahap != "animasi" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "tahap harus 'materi' atau 'animasi'; kuis dan soal spesial ditandai otomatis saat selesai"})
		return
	}

	p, err := ambilProgres(userID, id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	kolom := "materi_dibaca"
	if tahap == "animasi" {
		if !p.MateriDibaca {
			c.JSON(http.StatusForbidden, gin.H{"error": "selesaikan tahap Materi terlebih dahulu"})
			return
		}
		kolom = "animasi_dibuka"
	}

	err = config.DB.Model(&models.ProgresMateri{}).
		Where("id_progres_materi = ?", p.ID).
		Updates(map[string]interface{}{kolom: true, "terakhir_dibuka": time.Now()}).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyimpan progres"})
		return
	}

	var baru models.ProgresMateri
	if err := config.DB.First(&baru, p.ID).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"progres": buatProgresResp(baru)})
}

// Untuk kartu "Progres Belajar" dan tombol Evaluasi Akhir di beranda.
func RingkasanProgres(c *gin.Context) {
	userID := c.MustGet("id").(uint)

	var jumlahMateri int64
	if err := config.DB.Model(&models.Materi{}).Count(&jumlahMateri).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	var progres []models.ProgresMateri
	if err := config.DB.Where("id_user = ?", userID).Find(&progres).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	selesai := 0
	evaluasiTerbuka := false // terbuka kalau ada minimal satu materi yang lengkap sampai Soal Spesial
	for _, p := range progres {
		selesai += buatProgresResp(p).TahapSelesai
		if p.SpesialSelesai {
			evaluasiTerbuka = true
		}
	}

	total := int(jumlahMateri) * 4
	persen := 0
	if total > 0 {
		persen = selesai * 100 / total
	}

	c.JSON(http.StatusOK, gin.H{
		"tahap_selesai":    selesai,
		"tahap_total":      total,
		"persen":           persen,
		"evaluasi_terbuka": evaluasiTerbuka,
	})
}