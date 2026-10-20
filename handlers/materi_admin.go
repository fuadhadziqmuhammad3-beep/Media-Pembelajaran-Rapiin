package handlers

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"rapiin-backend/algoritma"
	"rapiin-backend/config"
	"rapiin-backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const (
	maksGambarPerMateri = 5
	maksUkuranGambar    = 2 << 20 // 2 MB
)

var ekstensiGambar = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/webp": ".webp",
}

type materiInput struct {
	Judul              string  `json:"judul" binding:"required,max=200"`
	IsiMateri          string  `json:"isi_materi" binding:"required"`
	Algoritma          string  `json:"algoritma" binding:"required"`
	Urutan             int     `json:"urutan" binding:"required,min=1"`
	PertanyaanPemantik *string `json:"pertanyaan_pemantik"`
	PetunjukPemantik   *string `json:"petunjuk_pemantik"`
	PetunjukPengerjaan *string `json:"petunjuk_pengerjaan"`
}

func bersihkanInputMateri(c *gin.Context, in *materiInput) bool {
	in.Judul = strings.TrimSpace(in.Judul)
	in.IsiMateri = strings.TrimSpace(in.IsiMateri)
	in.Algoritma = strings.TrimSpace(in.Algoritma)

	if in.Judul == "" || in.IsiMateri == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "judul dan isi materi tidak boleh kosong"})
		return false
	}
	if !algoritma.Valid(in.Algoritma) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "algoritma tidak dikenal", "pilihan": algoritma.Daftar})
		return false
	}
	return true
}

func DaftarAlgoritma(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"data": algoritma.Daftar})
}

func DaftarMateriAdmin(c *gin.Context) {
	var daftar []models.Materi
	err := config.DB.
		Preload("Admin", pilihKolomAdmin).
		Preload("GambarMateri", urutkanGambar).
		Order("urutan ASC, id_materi ASC").
		Find(&daftar).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	hasil := make([]materiResp, 0, len(daftar))
	for _, m := range daftar {
		r := buatMateriResp(m)
		r.IsiMateri = "" // daftar tidak perlu isi lengkap
		hasil = append(hasil, r)
	}
	c.JSON(http.StatusOK, gin.H{"data": hasil})
}

func DetailMateriAdmin(c *gin.Context) {
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	m, ok := cariMateri(c, id)
	if !ok {
		return
	}
	c.JSON(http.StatusOK, gin.H{"materi": buatMateriResp(m)})
}

func TambahMateri(c *gin.Context) {
	var in materiInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data tidak valid", "detail": err.Error()})
		return
	}
	if !bersihkanInputMateri(c, &in) {
		return
	}

	m := models.Materi{
		AdminID:            c.MustGet("id").(uint),
		Judul:              in.Judul,
		IsiMateri:          in.IsiMateri,
		Algoritma:          in.Algoritma,
		Urutan:             in.Urutan,
		PertanyaanPemantik: in.PertanyaanPemantik,
		PetunjukPemantik:   in.PetunjukPemantik,
		PetunjukPengerjaan: in.PetunjukPengerjaan,
	}
	if err := config.DB.Omit(clause.Associations).Create(&m).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyimpan materi"})
		return
	}

	hasil, ok := cariMateri(c, m.ID)
	if !ok {
		return
	}
	c.JSON(http.StatusCreated, gin.H{"materi": buatMateriResp(hasil)})
}

// PUT mengganti seluruh isi materi. Pembuat materi (admin_id) tidak berubah.
func UbahMateri(c *gin.Context) {
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	if !materiAda(c, id) {
		return
	}

	var in materiInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data tidak valid", "detail": err.Error()})
		return
	}
	if !bersihkanInputMateri(c, &in) {
		return
	}

	err := config.DB.Model(&models.Materi{}).Where("id_materi = ?", id).Updates(map[string]interface{}{
		"judul":               in.Judul,
		"isi_materi":          in.IsiMateri,
		"algoritma":           in.Algoritma,
		"urutan":              in.Urutan,
		"pertanyaan_pemantik": in.PertanyaanPemantik,
		"petunjuk_pemantik":   in.PetunjukPemantik,
		"petunjuk_pengerjaan": in.PetunjukPengerjaan,
	}).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyimpan perubahan"})
		return
	}

	hasil, ok := cariMateri(c, id)
	if !ok {
		return
	}
	c.JSON(http.StatusOK, gin.H{"materi": buatMateriResp(hasil)})
}

func HapusMateri(c *gin.Context) {
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	if !materiAda(c, id) {
		return
	}

	// Materi yang sudah dipakai (soal, sesi, atau progres user) tidak boleh dihapus.
	var terpakai int64
	for _, model := range []interface{}{&models.FormSoal{}, &models.Soal{}, &models.SesiKuis{}, &models.ProgresMateri{}} {
		var n int64
		if err := config.DB.Model(model).Where("id_materi = ?", id).Count(&n).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
			return
		}
		terpakai += n
	}
	if terpakai > 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "materi sudah dipakai (soal, sesi, atau progres user) sehingga tidak bisa dihapus"})
		return
	}

	var gambar []models.GambarMateri
	if err := config.DB.Where("id_materi = ?", id).Find(&gambar).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	err := config.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("id_materi = ?", id).Delete(&models.GambarMateri{}).Error; err != nil {
			return err
		}
		return tx.Delete(&models.Materi{}, id).Error
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menghapus materi"})
		return
	}

	for _, g := range gambar {
		os.Remove(filepath.Join(folderGambar, g.NamaFile))
	}
	c.JSON(http.StatusOK, gin.H{"pesan": "materi dihapus"})
}

func namaFileAcak(ekstensi string) (string, error) {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b) + ekstensi, nil
}

func UnggahGambarMateri(c *gin.Context) {
	idMateri, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	if !materiAda(c, idMateri) {
		return
	}

	var jumlah int64
	if err := config.DB.Model(&models.GambarMateri{}).Where("id_materi = ?", idMateri).Count(&jumlah).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	if jumlah >= maksGambarPerMateri {
		c.JSON(http.StatusConflict, gin.H{"error": "maksimal 5 gambar per materi"})
		return
	}

	// Batasi ukuran permintaan sebelum diproses (2 MB + sedikit ruang untuk header multipart).
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maksUkuranGambar+(512<<10))
	berkas, err := c.FormFile("gambar")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "berkas 'gambar' tidak ditemukan atau terlalu besar (maks. 2 MB)"})
		return
	}
	if berkas.Size > maksUkuranGambar {
		c.JSON(http.StatusRequestEntityTooLarge, gin.H{"error": "ukuran gambar maksimal 2 MB"})
		return
	}

	// Jenis file ditentukan dari isi file, bukan dari nama atau ekstensinya.
	f, err := berkas.Open()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal membaca berkas"})
		return
	}
	kepala := make([]byte, 512)
	n, _ := f.Read(kepala)
	f.Close()

	ekstensi, diizinkan := ekstensiGambar[http.DetectContentType(kepala[:n])]
	if !diizinkan {
		c.JSON(http.StatusBadRequest, gin.H{"error": "format gambar harus jpg, png, atau webp"})
		return
	}

	if err := os.MkdirAll(folderGambar, 0o755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyiapkan folder gambar"})
		return
	}
	nama, err := namaFileAcak(ekstensi)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	tujuan := filepath.Join(folderGambar, nama)
	if err := c.SaveUploadedFile(berkas, tujuan); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyimpan gambar"})
		return
	}

	var maks int
	if err := config.DB.Model(&models.GambarMateri{}).Where("id_materi = ?", idMateri).
		Select("COALESCE(MAX(urutan), 0)").Scan(&maks).Error; err != nil {
		os.Remove(tujuan)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	g := models.GambarMateri{MateriID: idMateri, NamaFile: nama, Urutan: maks + 1}
	if err := config.DB.Create(&g).Error; err != nil {
		os.Remove(tujuan)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyimpan data gambar"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"gambar": gambarResp{ID: g.ID, URL: urlGambar(g.NamaFile), Urutan: g.Urutan}})
}

func HapusGambarMateri(c *gin.Context) {
	idMateri, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	idGambar, ok := ambilIDParam(c, "id_gambar")
	if !ok {
		return
	}

	var g models.GambarMateri
	err := config.DB.Where("id_gambar = ? AND id_materi = ?", idGambar, idMateri).First(&g).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "gambar tidak ditemukan"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		}
		return
	}
	if err := config.DB.Delete(&g).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menghapus gambar"})
		return
	}
	os.Remove(filepath.Join(folderGambar, g.NamaFile))
	c.JSON(http.StatusOK, gin.H{"pesan": "gambar dihapus"})
}