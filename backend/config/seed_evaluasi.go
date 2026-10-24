package config

import (
	"log"

	"rapiin-backend/models"

	"gorm.io/gorm/clause"
)

// Membuat satu-satunya form Evaluasi Akhir kalau belum ada.
func SeedFormEvaluasi() {
	var jumlah int64
	DB.Model(&models.FormSoal{}).Where("tahap = ?", models.TahapEvaluasi).Count(&jumlah)
	if jumlah > 0 {
		return
	}

	var admin models.Admin
	if err := DB.Order("id_admin ASC").First(&admin).Error; err != nil {
		log.Println("Belum ada akun admin, form Evaluasi Akhir dibuat saat server dijalankan lagi")
		return
	}

	form := models.FormSoal{
		AdminID:      admin.ID,
		Tahap:        models.TahapEvaluasi,
		TipeSoal:     models.TipeFillBlank,
		JumlahTampil: 10,
	}
	if err := DB.Omit(clause.Associations).Create(&form).Error; err != nil {
		log.Fatal("Gagal membuat form Evaluasi Akhir: ", err)
	}
	log.Println("Form Evaluasi Akhir dibuat")
}