package handlers

import (
	"rapiin-backend/config"
	"rapiin-backend/models"
)

// Versi lama (tanpa batas), tetap dipakai dashboard dan pemanggil lain.
func muatPengguna(cari string) ([]penggunaRingkas, []models.ProgresMateri, int, error) {
	return muatPenggunaHalaman(cari, 0, 0)
}

// Jumlah semua pengguna yang cocok dengan kata cari (tanpa memperhatikan halaman).
func hitungPengguna(cari string) (int, error) {
	q := config.DB.Model(&models.User{})
	if cari != "" {
		pola := "%" + cari + "%"
		q = q.Where("nama LIKE ? OR email LIKE ? OR username LIKE ?", pola, pola, pola)
	}
	var jumlah int64
	if err := q.Count(&jumlah).Error; err != nil {
		return 0, err
	}
	return int(jumlah), nil
}
