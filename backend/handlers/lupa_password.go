package handlers

import (
	"errors"
	"fmt"
	"log"
	"net/http"
	"strings"
	"time"

	"rapiin-backend/config"
	"rapiin-backend/models"
	"rapiin-backend/utils"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type lupaPasswordInput struct {
	Email string `json:"email" binding:"required,email,max=100"`
}

type resetPasswordInput struct {
	Token        string `json:"token" binding:"required,len=64,hexadecimal"`
	PasswordBaru string `json:"password_baru" binding:"required,min=6,max=72"`
}

const (
	// Jawaban dibuat sama, ada atau tidaknya email terdaftar, supaya orang
	// tidak bisa memeriksa email siapa saja yang memiliki akun.
	pesanLupaPassword = "jika email terdaftar, tautan untuk mengatur ulang kata sandi telah dikirim"
	pesanTokenSalah   = "tautan reset tidak valid atau sudah kedaluwarsa"

	// Permintaan baru untuk akun yang sama ditolak diam-diam selama jeda ini.
	jedaPermintaanReset = 60 * time.Second
)

var errTokenSudahDipakai = errors.New("token reset sudah dipakai")
var errAkunResetHilang = errors.New("akun untuk token reset tidak ditemukan")

type akunReset struct {
	Peran string
	ID    uint
	Nama  string
	Aktif bool
}

// Mencari akun berdasarkan email: admin dulu, lalu pengguna (sama seperti Login).
// Mengembalikan nil, nil bila email tidak terdaftar.
func cariAkunReset(email string) (*akunReset, error) {
	var admin models.Admin
	err := config.DB.Where("email = ?", email).First(&admin).Error
	if err == nil {
		return &akunReset{Peran: utils.RoleAdmin, ID: admin.ID, Nama: admin.Nama, Aktif: true}, nil
	}
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, err
	}

	var user models.User
	err = config.DB.Where("email = ?", email).First(&user).Error
	if err == nil {
		return &akunReset{Peran: utils.RoleUser, ID: user.ID, Nama: user.Nama, Aktif: user.IsAktif}, nil
	}
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	return nil, err
}

// Membuat token baru (token lama milik akun yang sama dihapus) dan mengirim emailnya.
func buatDanKirimReset(a *akunReset, email string) error {
	var terbaru models.ResetPassword
	err := config.DB.Where("peran = ? AND id_akun = ?", a.Peran, a.ID).
		Order("dibuat DESC").Limit(1).Find(&terbaru).Error
	if err != nil {
		return err
	}
	if terbaru.ID != 0 && time.Since(terbaru.Dibuat) < jedaPermintaanReset {
		return nil
	}

	token, hash, err := utils.BuatTokenReset()
	if err != nil {
		return err
	}
	masa := utils.MasaBerlakuReset()

	err = config.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("peran = ? AND id_akun = ?", a.Peran, a.ID).
			Delete(&models.ResetPassword{}).Error; err != nil {
			return err
		}
		return tx.Create(&models.ResetPassword{
			Peran:       a.Peran,
			AkunID:      a.ID,
			TokenHash:   hash,
			Kedaluwarsa: time.Now().Add(masa),
		}).Error
	})
	if err != nil {
		return err
	}

	tautan := utils.TautanReset(utils.BasisTautanFrontend(), token)
	isi := fmt.Sprintf(
		"Halo %s,\n\n"+
			"Kami menerima permintaan untuk mengatur ulang kata sandi akun RAPIIN Anda.\n"+
			"Buka tautan berikut untuk membuat kata sandi baru (berlaku %d menit dan hanya bisa dipakai sekali):\n\n"+
			"%s\n\n"+
			"Jika Anda tidak merasa memintanya, abaikan email ini. Kata sandi Anda tidak berubah.\n",
		a.Nama, int(masa.Minutes()), tautan)

	// Dikirim di latar belakang agar waktu respons tidak membedakan email yang terdaftar.
	go func() {
		if err := utils.KirimEmail(email, "Atur ulang kata sandi RAPIIN", isi); err != nil {
			log.Printf("gagal mengirim email reset kata sandi: %v", err)
		}
	}()
	return nil
}

// POST /api/auth/lupa-password
func LupaPassword(c *gin.Context) {
	var in lupaPasswordInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data tidak valid", "detail": err.Error()})
		return
	}
	email := normalisasiEmail(in.Email)

	akun, err := cariAkunReset(email)
	if err != nil {
		log.Printf("lupa-password: gagal mencari akun: %v", err)
	} else if akun != nil && akun.Aktif {
		if err := buatDanKirimReset(akun, email); err != nil {
			log.Printf("lupa-password: gagal membuat token: %v", err)
		}
	}

	c.JSON(http.StatusOK, gin.H{"pesan": pesanLupaPassword})
}

// POST /api/auth/reset-password
func ResetPasswordDenganToken(c *gin.Context) {
	var in resetPasswordInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data tidak valid", "detail": err.Error()})
		return
	}

	hash := utils.HashTokenReset(strings.ToLower(in.Token))
	var rec models.ResetPassword
	err := config.DB.Where("token_hash = ? AND kedaluwarsa > ?", hash, time.Now()).
		Limit(1).Find(&rec).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	if rec.ID == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": pesanTokenSalah})
		return
	}
	if rec.Peran == utils.RoleAdmin && len(in.PasswordBaru) < 8 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "kata sandi admin minimal 8 karakter"})
		return
	}

	hashBaru, err := utils.HashPassword(in.PasswordBaru)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal mengatur ulang kata sandi"})
		return
	}

	err = config.DB.Transaction(func(tx *gorm.DB) error {
		// Hapus token lebih dulu: hanya satu permintaan yang boleh berhasil memakainya.
		hapus := tx.Where("id_reset = ?", rec.ID).Delete(&models.ResetPassword{})
		if hapus.Error != nil {
			return hapus.Error
		}
		if hapus.RowsAffected == 0 {
			return errTokenSudahDipakai
		}

		var ubah *gorm.DB
		if rec.Peran == utils.RoleAdmin {
			ubah = tx.Model(&models.Admin{}).Where("id_admin = ?", rec.AkunID).Update("password", hashBaru)
		} else {
			ubah = tx.Model(&models.User{}).Where("id_user = ?", rec.AkunID).Update("password", hashBaru)
		}
		if ubah.Error != nil {
			return ubah.Error
		}
		if ubah.RowsAffected == 0 {
			return errAkunResetHilang
		}

		// Token lain milik akun yang sama ikut dicabut.
		return tx.Where("peran = ? AND id_akun = ?", rec.Peran, rec.AkunID).
			Delete(&models.ResetPassword{}).Error
	})
	if errors.Is(err, errTokenSudahDipakai) || errors.Is(err, errAkunResetHilang) {
		c.JSON(http.StatusBadRequest, gin.H{"error": pesanTokenSalah})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal mengatur ulang kata sandi"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"pesan": "kata sandi berhasil diatur ulang, silakan login"})
}
