package models

import "time"

// Token sekali pakai untuk mengatur ulang kata sandi lewat email.
// Yang disimpan hanya hash token (SHA-256), bukan token aslinya.
type ResetPassword struct {
	ID          uint      `gorm:"column:id_reset;primaryKey;autoIncrement"`
	Peran       string    `gorm:"column:peran;size:10;not null;index:idx_reset_akun"`
	AkunID      uint      `gorm:"column:id_akun;not null;index:idx_reset_akun"`
	TokenHash   string    `gorm:"column:token_hash;size:64;uniqueIndex;not null"`
	Kedaluwarsa time.Time `gorm:"column:kedaluwarsa;not null"`
	Dibuat      time.Time `gorm:"column:dibuat;autoCreateTime"`
}

func (ResetPassword) TableName() string { return "reset_password" }
