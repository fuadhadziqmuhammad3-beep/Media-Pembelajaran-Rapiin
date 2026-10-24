package handlers

import (
	"net/http"
	"os"
	"path/filepath"

	"rapiin-backend/config"
	"rapiin-backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

const folderGambarSoal = "uploads/soal"

func urlGambarSoal(nama string) string {
	return "/" + folderGambarSoal + "/" + nama
}

// Mengubah nama file di database menjadi URL. Kalau soal tidak punya gambar hasilnya nil.
func urlGambarSoalPtr(nama *string) *string {
	if nama == nil || *nama == "" {
		return nil
	}
	u := urlGambarSoal(*nama)
	return &u
}

// Menghapus file gambar soal dari disk. Aman dipanggil dengan nil.
func hapusFileGambarSoal(nama *string) {
	if nama == nil || *nama == "" {
		return
	}
	os.Remove(filepath.Join(folderGambarSoal, filepath.Base(*nama)))
}

// Memeriksa dan menyimpan berkas dari field form "gambar". Aturannya sama dengan
// gambar materi: maksimal 2 MB, jenis file ditentukan dari isinya (jpg, png, webp),
// dan nama file diacak. Mengirim respons sendiri kalau gagal.
func simpanGambarUnggahan(c *gin.Context, folder string) (string, bool) {
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maksUkuranGambar+(512<<10))
	berkas, err := c.FormFile("gambar")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "berkas 'gambar' tidak ditemukan atau terlalu besar (maks. 2 MB)"})
		return "", false
	}
	if berkas.Size > maksUkuranGambar {
		c.JSON(http.StatusRequestEntityTooLarge, gin.H{"error": "ukuran gambar maksimal 2 MB"})
		return "", false
	}

	f, err := berkas.Open()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal membaca berkas"})
		return "", false
	}
	kepala := make([]byte, 512)
	n, _ := f.Read(kepala)
	f.Close()

	ekstensi, diizinkan := ekstensiGambar[http.DetectContentType(kepala[:n])]
	if !diizinkan {
		c.JSON(http.StatusBadRequest, gin.H{"error": "format gambar harus jpg, png, atau webp"})
		return "", false
	}

	if err := os.MkdirAll(folder, 0o755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyiapkan folder gambar"})
		return "", false
	}
	nama, err := namaFileAcak(ekstensi)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return "", false
	}
	if err := c.SaveUploadedFile(berkas, filepath.Join(folder, nama)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyimpan gambar"})
		return "", false
	}
	return nama, true
}

// Satu soal punya satu gambar. Mengunggah lagi menggantikan gambar yang lama.
func UnggahGambarSoal(c *gin.Context) {
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	soal, _, ok := cariSoal(c, id)
	if !ok {
		return
	}

	nama, ok := simpanGambarUnggahan(c, folderGambarSoal)
	if !ok {
		return
	}

	err := config.DB.Model(&models.Soal{}).Where("id_soal = ?", soal.ID).Update("gambar", nama).Error
	if err != nil {
		os.Remove(filepath.Join(folderGambarSoal, nama))
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyimpan data gambar"})
		return
	}
	hapusFileGambarSoal(soal.Gambar) // gambar lama, kalau ada
	c.JSON(http.StatusOK, gin.H{"gambar": urlGambarSoal(nama)})
}

func HapusGambarSoal(c *gin.Context) {
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	soal, _, ok := cariSoal(c, id)
	if !ok {
		return
	}
	if soal.Gambar == nil || *soal.Gambar == "" {
		c.JSON(http.StatusNotFound, gin.H{"error": "soal ini tidak punya gambar"})
		return
	}

	err := config.DB.Model(&models.Soal{}).Where("id_soal = ?", soal.ID).Update("gambar", gorm.Expr("NULL")).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menghapus gambar"})
		return
	}
	hapusFileGambarSoal(soal.Gambar)
	c.JSON(http.StatusOK, gin.H{"pesan": "gambar dihapus"})
}
