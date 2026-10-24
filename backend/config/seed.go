package config

import (
	"log"
	"os"
	"strings"

	"rapiin-backend/models"
	"rapiin-backend/utils"
)

func SeedAdmin() {
	email := strings.ToLower(strings.TrimSpace(os.Getenv("ADMIN_EMAIL")))
	password := os.Getenv("ADMIN_PASSWORD")
	if email == "" || password == "" {
		log.Println("ADMIN_EMAIL atau ADMIN_PASSWORD kosong, seed admin dilewati")
		return
	}

	var jumlah int64
	DB.Model(&models.Admin{}).Where("email = ?", email).Count(&jumlah)
	if jumlah > 0 {
		return
	}

    var jumlahUser int64
	DB.Model(&models.User{}).Where("email = ?", email).Count(&jumlahUser)
	if jumlahUser > 0 {
		log.Println("ADMIN_EMAIL sudah dipakai akun user, seed admin dilewati")
		return
	}

	hash, err := utils.HashPassword(password)
	if err != nil {
		log.Fatal("Gagal membuat hash password admin: ", err)
	}

	nama := os.Getenv("ADMIN_NAMA")
	if nama == "" {
		nama = "Admin"
	}
	username := os.Getenv("ADMIN_USERNAME")
	if username == "" {
		username = "admin"
	}

	admin := models.Admin{Nama: nama, Username: username, Email: email, Password: hash}
	if err := DB.Create(&admin).Error; err != nil {
		log.Fatal("Gagal membuat akun admin: ", err)
	}
	log.Println("Akun admin awal dibuat:", email)
}