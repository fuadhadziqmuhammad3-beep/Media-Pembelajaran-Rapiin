package handlers

import (
	"net/http"
	"strings"

	"rapiin-backend/config"
	"rapiin-backend/models"
	"rapiin-backend/utils"

	"github.com/gin-gonic/gin"
)

type tambahAdminInput struct {
	Nama     string `json:"nama" binding:"required,max=100"`
	Username string `json:"username" binding:"required,alphanum,min=3,max=50"`
	Email    string `json:"email" binding:"required,email,max=100"`
	Password string `json:"password" binding:"required,min=8,max=72"`
}

func adminUsernameSudahDipakai(username string) (bool, error) {
	var jumlah int64
	err := config.DB.Model(&models.Admin{}).Where("username = ?", username).Count(&jumlah).Error
	return jumlah > 0, err
}

func DaftarAdmin(c *gin.Context) {
	var daftar []models.Admin
	if err := config.DB.Order("id_admin ASC").Find(&daftar).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": daftar})
}

func TambahAdmin(c *gin.Context) {
	var input tambahAdminInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data tidak valid", "detail": err.Error()})
		return
	}

	nama := strings.TrimSpace(input.Nama)
	if nama == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "nama tidak boleh kosong"})
		return
	}
	email := normalisasiEmail(input.Email)
	username := strings.TrimSpace(input.Username)

	// Email harus unik di tabel admin DAN user (login memakai satu form)
	terpakai, err := emailSudahDipakai(email)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	if terpakai {
		c.JSON(http.StatusConflict, gin.H{"error": "email sudah terdaftar"})
		return
	}

	terpakai, err = adminUsernameSudahDipakai(username)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	if terpakai {
		c.JSON(http.StatusConflict, gin.H{"error": "username sudah dipakai"})
		return
	}

	hash, err := utils.HashPassword(input.Password)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	admin := models.Admin{Nama: nama, Username: username, Email: email, Password: hash}
	if err := config.DB.Create(&admin).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal membuat akun admin"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"akun": admin})
}