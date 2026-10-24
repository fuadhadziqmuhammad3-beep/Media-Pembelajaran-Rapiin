package handlers

import (
	"errors"
	"net/http"
	"strconv"
	"time"

	"rapiin-backend/config"
	"rapiin-backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

const folderGambar = "uploads/materi"

type adminRingkas struct {
	ID   uint   `json:"id_admin"`
	Nama string `json:"nama"`
}

type gambarResp struct {
	ID     uint   `json:"id_gambar"`
	URL    string `json:"url"`
	Urutan int    `json:"urutan"`
}

type materiResp struct {
	ID                 uint         `json:"id_materi"`
	Judul              string       `json:"judul"`
	IsiMateri          string       `json:"isi_materi,omitempty"`
	Algoritma          string       `json:"algoritma"`
	Urutan             int          `json:"urutan"`
	PertanyaanPemantik *string      `json:"pertanyaan_pemantik"`
	PetunjukPemantik   *string      `json:"petunjuk_pemantik"`
	PetunjukPengerjaan *string      `json:"petunjuk_pengerjaan"`
	TanggalDibuat      time.Time    `json:"tanggal_dibuat"`
	Admin              adminRingkas `json:"admin"`
	Gambar             []gambarResp `json:"gambar"`
}

func urlGambar(nama string) string {
	return "/" + folderGambar + "/" + nama
}

func buatMateriResp(m models.Materi) materiResp {
	gambar := make([]gambarResp, 0, len(m.GambarMateri))
	for _, g := range m.GambarMateri {
		gambar = append(gambar, gambarResp{ID: g.ID, URL: urlGambar(g.NamaFile), Urutan: g.Urutan})
	}
	return materiResp{
		ID:                 m.ID,
		Judul:              m.Judul,
		IsiMateri:          m.IsiMateri,
		Algoritma:          m.Algoritma,
		Urutan:             m.Urutan,
		PertanyaanPemantik: m.PertanyaanPemantik,
		PetunjukPemantik:   m.PetunjukPemantik,
		PetunjukPengerjaan: m.PetunjukPengerjaan,
		TanggalDibuat:      m.TanggalDibuat,
		Admin:              adminRingkas{ID: m.Admin.ID, Nama: m.Admin.Nama},
		Gambar:             gambar,
	}
}

// Hanya memuat kolom admin yang aman ditampilkan.
func pilihKolomAdmin(db *gorm.DB) *gorm.DB {
	return db.Select("id_admin", "nama")
}

func urutkanGambar(db *gorm.DB) *gorm.DB {
	return db.Order("urutan ASC")
}

func muatMateri(id uint) (models.Materi, error) {
	var m models.Materi
	err := config.DB.
		Preload("Admin", pilihKolomAdmin).
		Preload("GambarMateri", urutkanGambar).
		First(&m, id).Error
	return m, err
}

// Mengirim respons 404 atau 500 sendiri kalau gagal.
func cariMateri(c *gin.Context, id uint) (models.Materi, bool) {
	m, err := muatMateri(id)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "materi tidak ditemukan"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		}
		return m, false
	}
	return m, true
}

// Pengecekan ringan: materi ada atau tidak.
func materiAda(c *gin.Context, id uint) bool {
	var n int64
	if err := config.DB.Model(&models.Materi{}).Where("id_materi = ?", id).Count(&n).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return false
	}
	if n == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "materi tidak ditemukan"})
		return false
	}
	return true
}

func ambilIDParam(c *gin.Context, nama string) (uint, bool) {
	n, err := strconv.ParseUint(c.Param(nama), 10, 32)
	if err != nil || n == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "id tidak valid"})
		return 0, false
	}
	return uint(n), true
}