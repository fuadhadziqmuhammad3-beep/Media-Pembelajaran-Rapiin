package config

import (
	"fmt"
	"log"
	"os"

	"rapiin-backend/models"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/schema"
)

var DB *gorm.DB

func ConnectDatabase() {
	dsn := fmt.Sprintf(
		"%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local",
		os.Getenv("DB_USER"),
		os.Getenv("DB_PASSWORD"),
		os.Getenv("DB_HOST"),
		os.Getenv("DB_PORT"),
		os.Getenv("DB_NAME"),
	)

	db, err := gorm.Open(mysql.Open(dsn), &gorm.Config{
		NamingStrategy: schema.NamingStrategy{SingularTable: true},
	})
	if err != nil {
		log.Fatal("Gagal terhubung ke database: ", err)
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