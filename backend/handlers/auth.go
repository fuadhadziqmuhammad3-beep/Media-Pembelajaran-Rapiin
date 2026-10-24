package handlers

import (
	"errors"
	"net/http"
	"strings"

	"rapiin-backend/config"
	"rapiin-backend/models"
	"rapiin-backend/utils"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type registerInput struct {
	Nama     string `json:"nama" binding:"required,max=100"`
	Username string `json:"username" binding:"required,alphanum,min=3,max=50"`
	Email    string `json:"email" binding:"required,email,max=100"`
	Password string `json:"password" binding:"required,min=6,max=72"`
}

type loginInput struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

func normalisasiEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

// Email harus unik di tabel admin DAN user, karena login memakai satu form.
func emailSudahDipakai(email string) (bool, error) {
	var jumlahAdmin, jumlahUser int64
	if err := config.DB.Model(&models.Admin{}).Where("email = ?", email).Count(&jumlahAdmin).Error; err != nil {
		return false, err
	}
	if err := config.DB.Model(&models.User{}).Where("email = ?", email).Count(&jumlahUser).Error; err != nil {
		return false, err
	}
	return jumlahAdmin+jumlahUser > 0, nil
}

func usernameSudahDipakai(username string) (bool, error) {
	var jumlah int64
	err := config.DB.Model(&models.User{}).Where("username = ?", username).Count(&jumlah).Error
	return jumlah > 0, err
}

func Register(c *gin.Context) {
	var input registerInput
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

	terpakai, err := emailSudahDipakai(email)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	if terpakai {
		c.JSON(http.StatusConflict, gin.H{"error": "email sudah terdaftar"})
		return
	}

	terpakai, err = usernameSudahDipakai(username)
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

	user := models.User{
		Nama:     nama,
		Username: username,
		Email:    email,
		Password: hash,
		IsAktif:  true,
	}
	if err := config.DB.Create(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal membuat akun"})
		return
	}

	token, err := utils.GenerateToken(user.ID, utils.RoleUser)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal membuat token"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"token": token, "role": utils.RoleUser, "akun": user})
}

func Login(c *gin.Context) {
	var input loginInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data tidak valid", "detail": err.Error()})
		return
	}

	email := normalisasiEmail(input.Email)
	const pesanGagal = "email atau kata sandi salah"

	// 1. Cek tabel admin dulu
	var admin models.Admin
	err := config.DB.Where("email = ?", email).First(&admin).Error
	if err == nil {
		if !utils.CheckPassword(admin.Password, input.Password) {
			c.JSON(http.StatusUnauthorized, gin.H{"error": pesanGagal})
			return
		}
		token, err := utils.GenerateToken(admin.ID, utils.RoleAdmin)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal membuat token"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"token": token, "role": utils.RoleAdmin, "akun": admin})
		return
	}
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	// 2. Bukan admin, cek tabel user
	var user models.User
	err = config.DB.Where("email = ?", email).First(&user).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusUnauthorized, gin.H{"error": pesanGagal})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		}
		return
	}
	if !utils.CheckPassword(user.Password, input.Password) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": pesanGagal})
		return
	}
	if !user.IsAktif {
		c.JSON(http.StatusForbidden, gin.H{"error": "akun diblokir"})
		return
	}

	token, err := utils.GenerateToken(user.ID, utils.RoleUser)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal membuat token"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"token": token, "role": utils.RoleUser, "akun": user})
}

func Me(c *gin.Context) {
	id := c.MustGet("id").(uint)
	role := c.MustGet("role").(string)

	if role == utils.RoleAdmin {
		var admin models.Admin
		if err := config.DB.First(&admin, id).Error; err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "akun tidak ditemukan"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"role": role, "akun": admin})
		return
	}

	var user models.User
	if err := config.DB.First(&user, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "akun tidak ditemukan"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"role": role, "akun": user})
}