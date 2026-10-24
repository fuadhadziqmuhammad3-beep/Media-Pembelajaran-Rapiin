package handlers

import (
	"net/http"
	"strings"

	"rapiin-backend/config"
	"rapiin-backend/models"
	"rapiin-backend/utils"

	"github.com/gin-gonic/gin"
)

type gantiPasswordInput struct {
	PasswordLama string `json:"password_lama" binding:"required"`
	PasswordBaru string `json:"password_baru" binding:"required,min=6,max=72"`
}

// Admin membuat kata sandi sementara untuk pengguna yang lupa kata sandi.
// Kata sandi sementara hanya ditampilkan sekali di respons ini.
func ResetPasswordPengguna(c *gin.Context) {
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	user, ok := cariUser(c, id)
	if !ok {
		return
	}

	sementara, err := utils.GeneratePasswordSementara(10)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	hash, err := utils.HashPassword(sementara)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	err = config.DB.Model(&user).Select("Password").Updates(models.User{Password: hash}).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal mereset kata sandi"})
		return
	}

	c.Header("Cache-Control", "no-store")
	c.JSON(http.StatusOK, gin.H{
		"pesan":              "kata sandi direset, berikan kata sandi sementara ini ke pengguna",
		"id_user":            user.ID,
		"email":              user.Email,
		"password_sementara": sementara,
	})
}

// Pengguna (atau admin) yang sedang login mengganti kata sandinya sendiri.
func GantiPassword(c *gin.Context) {
	var in gantiPasswordInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data tidak valid", "detail": err.Error()})
		return
	}
	if in.PasswordLama == in.PasswordBaru {
		c.JSON(http.StatusBadRequest, gin.H{"error": "kata sandi baru tidak boleh sama dengan yang lama"})
		return
	}
	if strings.TrimSpace(in.PasswordBaru) == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "kata sandi baru tidak boleh kosong"})
		return
	}

	idVal, adaID := c.Get("id")
	roleVal, adaRole := c.Get("role")
	id, idOK := idVal.(uint)
	role, roleOK := roleVal.(string)
	if !adaID || !adaRole || !idOK || !roleOK {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "silakan login terlebih dahulu"})
		return
	}

	// Salah kata sandi lama memakai 400, bukan 401, supaya frontend tidak
	// mengira token habis lalu mengeluarkan pengguna dari aplikasi.
	const pesanLamaSalah = "kata sandi lama salah"
	const pesanGagal = "gagal mengubah kata sandi"

	if role == utils.RoleAdmin {
		if len(in.PasswordBaru) < 8 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "kata sandi admin minimal 8 karakter"})
			return
		}
		var admin models.Admin
		if err := config.DB.First(&admin, id).Error; err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "akun tidak ditemukan"})
			return
		}
		if !utils.CheckPassword(admin.Password, in.PasswordLama) {
			c.JSON(http.StatusBadRequest, gin.H{"error": pesanLamaSalah})
			return
		}
		hash, err := utils.HashPassword(in.PasswordBaru)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": pesanGagal})
			return
		}
		if err := config.DB.Model(&admin).Select("Password").Updates(models.Admin{Password: hash}).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": pesanGagal})
			return
		}
		c.JSON(http.StatusOK, gin.H{"pesan": "kata sandi berhasil diubah"})
		return
	}

	var user models.User
	if err := config.DB.First(&user, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "akun tidak ditemukan"})
		return
	}
	if !utils.CheckPassword(user.Password, in.PasswordLama) {
		c.JSON(http.StatusBadRequest, gin.H{"error": pesanLamaSalah})
		return
	}
	hash, err := utils.HashPassword(in.PasswordBaru)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": pesanGagal})
		return
	}
	if err := config.DB.Model(&user).Select("Password").Updates(models.User{Password: hash}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": pesanGagal})
		return
	}
	c.JSON(http.StatusOK, gin.H{"pesan": "kata sandi berhasil diubah"})
}
