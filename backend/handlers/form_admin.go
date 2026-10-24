package handlers

import (
	"errors"
	"net/http"

	"rapiin-backend/config"
	"rapiin-backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type formInput struct {
	TipeSoal     string `json:"tipe_soal"`
	JumlahTampil int    `json:"jumlah_tampil"`
}

type ubahFormInput struct {
	JumlahTampil int `json:"jumlah_tampil"`
}

type ringkasanMateri struct {
	IDMateri   uint   `json:"id_materi"`
	Judul      string `json:"judul"`
	JumlahSoal int    `json:"jumlah_soal"`
	Cukup      bool   `json:"cukup"`
	Kurang     int    `json:"kurang"`
}

// fill_blank = tahap Kuis, drag_drop = tahap Soal Spesial
func tahapDariTipe(tipe string) (string, bool) {
	switch tipe {
	case models.TipeFillBlank:
		return models.TahapKuis, true
	case models.TipeDragDrop:
		return models.TahapSpesial, true
	}
	return "", false
}

func DaftarFormMateri(c *gin.Context) {
	idMateri, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	if !materiAda(c, idMateri) {
		return
	}

	var daftar []models.FormSoal
	err := config.DB.Preload("Admin", pilihKolomAdmin).
		Where("id_materi = ?", idMateri).
		Order("tahap ASC").
		Find(&daftar).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	ids := make([]uint, 0, len(daftar))
	for _, f := range daftar {
		ids = append(ids, f.ID)
	}
	jumlah, err := hitungSoalPerForm(ids)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	hasil := make([]formResp, 0, len(daftar))
	for _, f := range daftar {
		hasil = append(hasil, buatFormResp(f, jumlah[f.ID]))
	}
	c.JSON(http.StatusOK, gin.H{"data": hasil})
}

func TambahForm(c *gin.Context) {
	idMateri, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	if !materiAda(c, idMateri) {
		return
	}

	var in formInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data tidak valid", "detail": err.Error()})
		return
	}
	tahap, valid := tahapDariTipe(in.TipeSoal)
	if !valid {
		c.JSON(http.StatusBadRequest, gin.H{"error": "tipe_soal harus 'fill_blank' atau 'drag_drop'"})
		return
	}

	if in.JumlahTampil == 0 {
		if tahap == models.TahapKuis {
			in.JumlahTampil = 5
		} else {
			in.JumlahTampil = 1
		}
	}
	if in.JumlahTampil < 1 || in.JumlahTampil > 50 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "jumlah_tampil harus antara 1 dan 50"})
		return
	}

	var sudahAda int64
	err := config.DB.Model(&models.FormSoal{}).
		Where("id_materi = ? AND tahap = ?", idMateri, tahap).
		Count(&sudahAda).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	if sudahAda > 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "materi ini sudah punya form " + tahap + "; tambahkan soal ke form yang sudah ada"})
		return
	}

	form := models.FormSoal{
		AdminID:      c.MustGet("id").(uint),
		MateriID:     &idMateri,
		Tahap:        tahap,
		TipeSoal:     in.TipeSoal,
		JumlahTampil: in.JumlahTampil,
	}
	if err := config.DB.Omit(clause.Associations).Create(&form).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyimpan form"})
		return
	}

	hasil, ok := cariForm(c, form.ID)
	if !ok {
		return
	}
	c.JSON(http.StatusCreated, gin.H{"form": buatFormResp(hasil, 0)})
}

func DetailForm(c *gin.Context) {
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	f, ok := cariForm(c, id)
	if !ok {
		return
	}

	var soal []models.Soal
	err := config.DB.Preload("KunciJawaban", urutkanKunci).
		Scopes(urutkanSoal).
		Where("id_form = ?", f.ID).
		Find(&soal).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"form": buatFormDetailResp(f, soal)})
}

// Untuk tab "Evaluasi Akhir" di Bank Soal admin.
func DetailFormEvaluasi(c *gin.Context) {
	var f models.FormSoal
	err := config.DB.Preload("Admin", pilihKolomAdmin).
		Where("tahap = ?", models.TahapEvaluasi).
		First(&f).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "form evaluasi belum dibuat; jalankan ulang server setelah akun admin ada"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		}
		return
	}

	var soal []models.Soal
	err = config.DB.Preload("KunciJawaban", urutkanKunci).
		Scopes(urutkanSoal).
		Where("id_form = ?", f.ID).
		Find(&soal).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	var materi []models.Materi
	if err := config.DB.Select("id_materi", "judul").Order("urutan ASC, id_materi ASC").Find(&materi).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	hitung := map[uint]int{}
	for _, s := range soal {
		hitung[s.MateriID]++
	}
	ringkasan := make([]ringkasanMateri, 0, len(materi))
	for _, m := range materi {
		n := hitung[m.ID]
		kurang := minimalSoalEvaluasiPerMateri - n
		if kurang < 0 {
			kurang = 0
		}
		ringkasan = append(ringkasan, ringkasanMateri{
			IDMateri: m.ID, Judul: m.Judul, JumlahSoal: n, Cukup: kurang == 0, Kurang: kurang,
		})
	}

	c.JSON(http.StatusOK, gin.H{
		"form":             buatFormDetailResp(f, soal),
		"ringkasan_materi": ringkasan,
	})
}

// Hanya jumlah_tampil yang boleh diubah; tipe, tahap, dan materi tetap.
func UbahForm(c *gin.Context) {
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	f, ok := cariForm(c, id)
	if !ok {
		return
	}

	var in ubahFormInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data tidak valid", "detail": err.Error()})
		return
	}
	if in.JumlahTampil < 1 || in.JumlahTampil > 50 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "jumlah_tampil harus antara 1 dan 50"})
		return
	}

	err := config.DB.Model(&models.FormSoal{}).Where("id_form = ?", f.ID).Update("jumlah_tampil", in.JumlahTampil).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyimpan perubahan"})
		return
	}

	hasil, ok := cariForm(c, f.ID)
	if !ok {
		return
	}
	jumlah, err := hitungSoalPerForm([]uint{f.ID})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"form": buatFormResp(hasil, jumlah[f.ID])})
}

func HapusForm(c *gin.Context) {
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	f, ok := cariForm(c, id)
	if !ok {
		return
	}
	if f.Tahap == models.TahapEvaluasi {
		c.JSON(http.StatusConflict, gin.H{"error": "form Evaluasi Akhir tidak bisa dihapus; hapus soal di dalamnya satu per satu"})
		return
	}

	// Form yang soalnya sudah pernah dijawab user tidak boleh dihapus.
	soalDiForm := config.DB.Model(&models.Soal{}).Select("id_soal").Where("id_form = ?", id)
	var terjawab int64
	if err := config.DB.Model(&models.JawabanUser{}).Where("id_soal IN (?)", soalDiForm).Count(&terjawab).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	if terjawab > 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "soal di form ini sudah pernah dijawab user sehingga form tidak bisa dihapus"})
		return
	}

	// Catat nama file gambar soal sebelum barisnya terhapus
	var gambarSoal []string
	err := config.DB.Model(&models.Soal{}).
		Where("id_form = ? AND gambar IS NOT NULL AND gambar <> ''", id).
		Pluck("gambar", &gambarSoal).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	err = config.DB.Transaction(func(tx *gorm.DB) error {
		sub := tx.Model(&models.Soal{}).Select("id_soal").Where("id_form = ?", id)
		if err := tx.Where("id_soal IN (?)", sub).Delete(&models.KunciJawaban{}).Error; err != nil {
			return err
		}
		if err := tx.Where("id_form = ?", id).Delete(&models.Soal{}).Error; err != nil {
			return err
		}
		return tx.Delete(&models.FormSoal{}, id).Error
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menghapus form"})
		return
	}
	for i := range gambarSoal {
		hapusFileGambarSoal(&gambarSoal[i])
	}
	c.JSON(http.StatusOK, gin.H{"pesan": "form dihapus"})
}
