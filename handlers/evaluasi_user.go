package handlers

import (
	"errors"
	"net/http"
	"time"

	"rapiin-backend/config"
	"rapiin-backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

var errTidakAdaSoalEvaluasi = errors.New("tidak ada soal evaluasi yang sesuai")

// Materi yang sudah diselesaikan user sampai Soal Spesial.
func materiSelesaiUser(userID uint) ([]uint, error) {
	var ids []uint
	err := config.DB.Model(&models.ProgresMateri{}).
		Where("id_user = ? AND spesial_selesai = ?", userID, true).
		Pluck("id_materi", &ids).Error
	return ids, err
}

func cariFormEvaluasi() (models.FormSoal, error) {
	var f models.FormSoal
	err := config.DB.Where("tahap = ?", models.TahapEvaluasi).First(&f).Error
	return f, err
}

// Mengembalikan nil kalau tidak ada sesi dengan status tersebut.
func ambilSesiEvaluasi(userID uint, status string) (*models.SesiKuis, error) {
	var s models.SesiKuis
	err := config.DB.
		Where("id_user = ? AND tahap = ? AND status = ?", userID, models.TahapEvaluasi, status).
		Order("id_sesi_kuis DESC").
		First(&s).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &s, nil
}

func ringkasPtr(s *models.SesiKuis) *sesiRingkas {
	if s == nil {
		return nil
	}
	r := buatSesiRingkas(*s)
	return &r
}

func StatusEvaluasi(c *gin.Context) {
	userID := c.MustGet("id").(uint)

	materi, err := materiSelesaiUser(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	jumlahTampil := 10
	var soalTersedia int64
	form, err := cariFormEvaluasi()
	switch {
	case err == nil:
		jumlahTampil = form.JumlahTampil
		if len(materi) > 0 {
			err = config.DB.Model(&models.Soal{}).
				Where("id_form = ? AND id_materi IN ?", form.ID, materi).
				Count(&soalTersedia).Error
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
				return
			}
		}
	case !errors.Is(err, gorm.ErrRecordNotFound):
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	berlangsung, err := ambilSesiEvaluasi(userID, models.StatusSesiBerlangsung)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	selesai, err := ambilSesiEvaluasi(userID, models.StatusSesiSelesai)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	terbuka := true
	alasan := ""
	switch {
	case berlangsung != nil:
		// Sesi yang sudah berjalan selalu boleh dilanjutkan
	case len(materi) == 0:
		terbuka = false
		alasan = "selesaikan minimal satu materi sampai Soal Spesial untuk membuka Evaluasi Akhir"
	case soalTersedia == 0:
		terbuka = false
		alasan = "belum ada soal evaluasi untuk materi yang sudah kamu selesaikan"
	}

	c.JSON(http.StatusOK, gin.H{
		"terbuka":          terbuka,
		"alasan":           alasan,
		"materi_selesai":   len(materi),
		"soal_tersedia":    soalTersedia,
		"jumlah_tampil":    jumlahTampil,
		"berlangsung":      ringkasPtr(berlangsung),
		"terakhir_selesai": ringkasPtr(selesai),
	})
}

func MulaiEvaluasi(c *gin.Context) {
	userID := c.MustGet("id").(uint)

	materi, err := materiSelesaiUser(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	if len(materi) == 0 {
		c.JSON(http.StatusForbidden, gin.H{"error": "selesaikan minimal satu materi sampai Soal Spesial untuk membuka Evaluasi Akhir"})
		return
	}

	form, err := cariFormEvaluasi()
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Evaluasi Akhir belum tersedia"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		}
		return
	}

	var sesi models.SesiKuis
	dilanjutkan := false
	err = config.DB.Transaction(func(tx *gorm.DB) error {
		// Baris user dikunci supaya dua klik cepat tidak membuat dua sesi
		var kunci models.User
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Select("id_user").First(&kunci, userID).Error; err != nil {
			return err
		}

		err := tx.
			Where("id_user = ? AND tahap = ? AND status = ?", userID, models.TahapEvaluasi, models.StatusSesiBerlangsung).
			Order("id_sesi_kuis DESC").
			First(&sesi).Error
		if err == nil {
			dilanjutkan = true
			return nil
		}
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			return err
		}

		var soal []models.Soal
		err = tx.Where("id_form = ? AND id_materi IN ?", form.ID, materi).
			Order("RAND()").
			Limit(form.JumlahTampil).
			Find(&soal).Error
		if err != nil {
			return err
		}
		if len(soal) == 0 {
			return errTidakAdaSoalEvaluasi
		}

		sesi = models.SesiKuis{
			UserID:     userID,
			Tahap:      models.TahapEvaluasi,
			WaktuMulai: time.Now(),
			Status:     models.StatusSesiBerlangsung,
			JumlahSoal: len(soal),
		}
		if err := tx.Omit(clause.Associations).Create(&sesi).Error; err != nil {
			return err
		}
		baris := make([]models.JawabanUser, 0, len(soal))
		for _, s := range soal {
			baris = append(baris, models.JawabanUser{
				SesiKuisID: sesi.ID,
				SoalID:     s.ID,
				Status:     models.StatusJawabanBelum,
			})
		}
		return tx.Omit(clause.Associations).Create(&baris).Error
	})

	switch {
	case err == nil && dilanjutkan:
		kirimSesi(c, http.StatusOK, sesi)
	case err == nil:
		kirimSesi(c, http.StatusCreated, sesi)
	case errors.Is(err, errTidakAdaSoalEvaluasi):
		c.JSON(http.StatusNotFound, gin.H{"error": "belum ada soal evaluasi untuk materi yang sudah kamu selesaikan"})
	default:
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal memulai evaluasi"})
	}
}

// Untuk menu "Evaluasi": pembahasan sesi evaluasi terakhir yang SELESAI.
// Sesi baru yang belum selesai tidak menggantikannya.
func EvaluasiTerakhir(c *gin.Context) {
	userID := c.MustGet("id").(uint)

	sesi, err := ambilSesiEvaluasi(userID, models.StatusSesiSelesai)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	if sesi == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "belum ada evaluasi yang selesai dikerjakan"})
		return
	}
	kirimPembahasan(c, *sesi)
}