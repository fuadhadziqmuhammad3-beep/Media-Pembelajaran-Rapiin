package handlers

import (
	"net/http"

	"rapiin-backend/algoritma"
	"rapiin-backend/config"
	"rapiin-backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// Isi tambahan pembahasan untuk soal drag and drop: seluruh langkah yang benar,
// lengkap dengan penjelasan dan baris kode, supaya bisa diputar ulang sebagai animasi.
type pembahasanSpesial struct {
	Algoritma       string              `json:"algoritma"`
	ArahUrutan      string              `json:"arah_urutan"`
	DataAwal        []int               `json:"data_awal"`
	KodeC           []string            `json:"kode_c"`
	LangkahBenar    []algoritma.Langkah `json:"langkah_benar"`
	LangkahDiterima int                 `json:"langkah_diterima"`
	JumlahPetunjuk  int                 `json:"jumlah_petunjuk"`
	PointDidapat    int                 `json:"point_didapat"`
}

type pembahasanSoalResp struct {
	Nomor       int                `json:"nomor"`
	IDSoal      uint               `json:"id_soal"`
	IDMateri    uint               `json:"id_materi"`
	JudulMateri string             `json:"judul_materi"`
	TipeSoal    string             `json:"tipe_soal"`
	Pertanyaan  string             `json:"pertanyaan"`
	Gambar      *string            `json:"gambar"`
	KodeSoal    *string            `json:"kode_soal"`
	Status      string             `json:"status"`
	JumlahSalah int                `json:"jumlah_salah"`
	JawabanUser []string           `json:"jawaban_user"`
	Kunci       []kunciResp        `json:"kunci"`
	Pembahasan  *string            `json:"pembahasan"`
	Spesial     *pembahasanSpesial `json:"spesial,omitempty"`
}

func pilihKolomMateri(db *gorm.DB) *gorm.DB {
	return db.Select("id_materi", "judul")
}

func buatPembahasanSpesial(j models.JawabanUser, data []int, arah, namaAlgo string) *pembahasanSpesial {
	mesin, ada := algoritma.Cari(namaAlgo)
	if !ada {
		return nil
	}
	return &pembahasanSpesial{
		Algoritma:       namaAlgo,
		ArahUrutan:      arah,
		DataAwal:        data,
		KodeC:           mesin.KodeC(arah),
		LangkahBenar:    mesin.HitungLangkah(data, arah),
		LangkahDiterima: len(bacaLangkahTersimpan(j.JawabanTeks)),
		JumlahPetunjuk:  j.JumlahPetunjuk,
		PointDidapat:    j.PointDidapat,
	}
}

func PembahasanSesi(c *gin.Context) {
	userID := c.MustGet("id").(uint)
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	sesi, ok := cariSesiUser(c, userID, id)
	if !ok {
		return
	}
	kirimPembahasan(c, sesi)
}

// Dipakai oleh PembahasanSesi dan oleh menu Evaluasi.
func kirimPembahasan(c *gin.Context, sesi models.SesiKuis) {
	if sesi.Status != models.StatusSesiSelesai {
		c.JSON(http.StatusForbidden, gin.H{"error": "pembahasan terbuka setelah sesi selesai"})
		return
	}

	var jawaban []models.JawabanUser
	err := config.DB.
		Preload("Soal.KunciJawaban", urutkanKunci).
		Preload("Soal.Materi", pilihKolomMateri).
		Where("id_sesi_kuis = ?", sesi.ID).
		Find(&jawaban).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	urutkanJawaban(jawaban)

	namaAlgo := namaAlgoritmaMateri(sesi.MateriID)
	daftar := make([]pembahasanSoalResp, 0, len(jawaban))
	for i, j := range jawaban {
		item := pembahasanSoalResp{
			Nomor:       i + 1,
			IDSoal:      j.SoalID,
			IDMateri:    j.Soal.MateriID,
			JudulMateri: j.Soal.Materi.Judul,
			TipeSoal:    models.TipeFillBlank,
			Pertanyaan:  j.Soal.Pertanyaan,
			Gambar:      urlGambarSoalPtr(j.Soal.Gambar),
			
			KodeSoal:    j.Soal.KodeSoal,
			Status:      j.Status,
			JumlahSalah: j.JumlahSalah,
			JawabanUser: bacaJawabanTeks(j.JawabanTeks),
			Kunci:       buatSoalAdminResp(j.Soal).Kunci,
			Pembahasan:  j.Soal.Pembahasan,
		}
		if item.Kunci == nil {
			item.Kunci = []kunciResp{}
		}
		if data, arah, ada := dataDanArah(j.Soal); ada {
			item.TipeSoal = models.TipeDragDrop
			item.JawabanUser = []string{}
			item.Kunci = []kunciResp{}
			item.Spesial = buatPembahasanSpesial(j, data, arah, namaAlgo)
		}
		daftar = append(daftar, item)
	}
	c.JSON(http.StatusOK, gin.H{"sesi": buatSesiRingkas(sesi), "pembahasan": daftar})
}