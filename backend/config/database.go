package config

import (
	"fmt"
	"log"
	"net/url"
	"os"
	"strings"
	"time"

	"rapiin-backend/models"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/schema"
)

var DB *gorm.DB

// buatDSN menyusun alamat koneksi MySQL dari variabel lingkungan.
//
// DB_TLS (opsional) mengatur enkripsi koneksi:
//   - kosong atau "false" : tanpa TLS (MySQL lokal seperti Laragon atau XAMPP)
//   - "true"              : TLS dengan sertifikat server diverifikasi (TiDB Cloud, Aiven, dan sejenisnya)
//   - "skip-verify"       : TLS tanpa verifikasi sertifikat (hanya untuk uji coba)
func buatDSN() string {
	dsn := fmt.Sprintf(
		"%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local",
		os.Getenv("DB_USER"),
		os.Getenv("DB_PASSWORD"),
		os.Getenv("DB_HOST"),
		os.Getenv("DB_PORT"),
		os.Getenv("DB_NAME"),
	)
	switch tls := strings.ToLower(strings.TrimSpace(os.Getenv("DB_TLS"))); tls {
	case "", "false":
		// tanpa TLS
	case "true", "skip-verify":
		dsn += "&tls=" + url.QueryEscape(tls)
	default:
		log.Fatalf("DB_TLS tidak dikenal: %q (pakai true, skip-verify, atau kosongkan)", tls)
	}
	return dsn
}

func ConnectDatabase() {
	db, err := gorm.Open(mysql.Open(buatDSN()), &gorm.Config{
		NamingStrategy: schema.NamingStrategy{SingularTable: true},
	})
	if err != nil {
		log.Fatal("Gagal terhubung ke database: ", err)
	}

	// Database di hosting sering menutup koneksi yang menganggur; batasi umur koneksi
	// supaya tidak memakai koneksi yang sudah mati.
	if sqlDB, err := db.DB(); err == nil {
		sqlDB.SetMaxOpenConns(10)
		sqlDB.SetMaxIdleConns(5)
		sqlDB.SetConnMaxLifetime(5 * time.Minute)
	}

	err = db.AutoMigrate(
		&models.Admin{},
		&models.User{},
		&models.Materi{},
		&models.GambarMateri{},
		&models.FormSoal{},
		&models.Soal{},
		&models.KunciJawaban{},
		&models.SesiKuis{},
		&models.JawabanUser{},
		&models.ProgresMateri{},
		&models.ResetPassword{},
	)
	if err != nil {
		log.Fatal("Gagal migrasi tabel: ", err)
	}

	DB = db
	log.Println("Berhasil terhubung ke database dan migrasi tabel")
}
