package handlers

import (
	"net/http"

	"rapiin-backend/config"
	"rapiin-backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

func muatSoal(id uint) (models.Soal, error) {
	var s models.Soal
	err := config.DB.Preload("KunciJawaban", urutkanKunci).First(&s, id).Error
	return s, err
}

func TambahSoal(c *gin.Context) {
	idForm, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	form, ok := cariForm(c, idForm)
	if !ok {
		return
	}

	var in soalInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data tidak valid", "detail": err.Error()})
		return
	}
	siap, pesan := validasiSoal(form.TipeSoal, &in)
	if pesan != "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": pesan})
		return
	}

	// Soal di form biasa ikut materi form; soal Evaluasi wajib menyebut materinya sendiri.
	var materiID uint
	if form.MateriID != nil {
		materiID = *form.MateriID
	} else {
		if in.IDMateri == 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "id_materi wajib diisi untuk soal Evaluasi Akhir"})
			return
		}
		if !materiAda(c, in.IDMateri) {
			return
		}
		materiID = in.IDMateri
	}

	var nomor int
	if in.NomorUrut != nil {
		if *in.NomorUrut < 1 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "nomor_urut minimal 1"})
			return
		}
		nomor = *in.NomorUrut
	} else {
		var maks int
		err := config.DB.Model(&models.Soal{}).
			Where("id_form = ?", form.ID).
			Select("COALESCE(MAX(nomor_urut), 0)").
			Scan(&maks).Error
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
			return
		}
		nomor = maks + 1
	}

	soal := models.Soal{
		FormID:     form.ID,
		MateriID:   materiID,
		NomorUrut:  nomor,
		Pertanyaan: siap.Pertanyaan,
		Pembahasan: siap.Pembahasan,
		BatasSalah: siap.BatasSalah,
		KodeSoal:   siap.KodeSoal,
		ArahUrutan: siap.ArahUrutan,
		DataAwal:   siap.DataAwal,
	}
	err := config.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Omit(clause.Associations).Create(&soal).Error; err != nil {
			return err
		}
		for i := range siap.Kunci {
			siap.Kunci[i].SoalID = soal.ID
		}
		if len(siap.Kunci) > 0 {
			return tx.Create(&siap.Kunci).Error
		}
		return nil
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyimpan soal"})
		return
	}

	hasil, err := muatSoal(soal.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"soal": buatSoalAdminResp(hasil)})
}

func DetailSoal(c *gin.Context) {
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	s, _, ok := cariSoal(c, id)
	if !ok {
		return
	}
	c.JSON(http.StatusOK, gin.H{"soal": buatSoalAdminResp(s)})
}

// PUT mengganti seluruh isi soal. Tipe soal mengikuti form induknya dan tidak bisa diubah.
func UbahSoal(c *gin.Context) {
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	soal, form, ok := cariSoal(c, id)
	if !ok {
		return
	}

	var in soalInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data tidak valid", "detail": err.Error()})
		return
	}
	siap, pesan := validasiSoal(form.TipeSoal, &in)
	if pesan != "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": pesan})
		return
	}

	perubahan := map[string]interface{}{
		"pertanyaan":  siap.Pertanyaan,
		"pembahasan":  siap.Pembahasan,
		"batas_salah": siap.BatasSalah,
		"kode_soal":   siap.KodeSoal,
		"arah_urutan": siap.ArahUrutan,
		"data_awal":   siap.DataAwal,
	}
	if in.NomorUrut != nil {
		if *in.NomorUrut < 1 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "nomor_urut minimal 1"})
			return
		}
		perubahan["nomor_urut"] = *in.NomorUrut
	}
	// Materi hanya boleh dipindah untuk soal di form Evaluasi
	if form.MateriID == nil && in.IDMateri != 0 {
		if !materiAda(c, in.IDMateri) {
			return
		}
		perubahan["id_materi"] = in.IDMateri
	}

	err := config.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&models.Soal{}).Where("id_soal = ?", soal.ID).Updates(perubahan).Error; err != nil {
			return err
		}
		if err := tx.Where("id_soal = ?", soal.ID).Delete(&models.KunciJawaban{}).Error; err != nil {
			return err
		}
		for i := range siap.Kunci {
			siap.Kunci[i].SoalID = soal.ID
		}
		if len(siap.Kunci) > 0 {
			return tx.Create(&siap.Kunci).Error
		}
		return nil
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyimpan perubahan"})
		return
	}

	hasil, err := muatSoal(soal.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"soal": buatSoalAdminResp(hasil)})
}

func HapusSoal(c *gin.Context) {
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	soal, _, ok := cariSoal(c, id)
	if !ok {
		return
	}

	var terjawab int64
	if err := config.DB.Model(&models.JawabanUser{}).Where("id_soal = ?", soal.ID).Count(&terjawab).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	if terjawab > 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "soal ini sudah pernah dijawab user sehingga tidak bisa dihapus"})
		return
	}

	err := config.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("id_soal = ?", soal.ID).Delete(&models.KunciJawaban{}).Error; err != nil {
			return err
		}
		return tx.Delete(&models.Soal{}, soal.ID).Error
	})
	if err != nil {
		hapusFileGambarSoal(soal.Gambar)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menghapus soal"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"pesan": "soal dihapus"})
}