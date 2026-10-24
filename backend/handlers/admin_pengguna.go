package handlers

import (
	"errors"
	"net/http"
	"strings"
	"time"

	"rapiin-backend/config"
	"rapiin-backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type skorRingkas struct {
	JumlahBenar int `json:"jumlah_benar"`
	JumlahSoal  int `json:"jumlah_soal"`
}

type penggunaRingkas struct {
	ID                uint         `json:"id_user"`
	Nama              string       `json:"nama"`
	Username          string       `json:"username"`
	Email             string       `json:"email"`
	IsAktif           bool         `json:"is_aktif"`
	TanggalBergabung  time.Time    `json:"tanggal_bergabung"`
	JumlahMateri      int          `json:"jumlah_materi"`
	TahapSelesai      int          `json:"tahap_selesai"`
	TahapTotal        int          `json:"tahap_total"`
	Persen            int          `json:"persen"`
	KuisSelesai       int          `json:"kuis_selesai"`
	SpesialSelesai    int          `json:"spesial_selesai"`
	Evaluasi          *skorRingkas `json:"evaluasi"`
	AktivitasTerakhir time.Time    `json:"aktivitas_terakhir"`
}

type penggunaDetail struct {
	ID                uint      `json:"id_user"`
	Nama              string    `json:"nama"`
	Username          string    `json:"username"`
	Email             string    `json:"email"`
	IsAktif           bool      `json:"is_aktif"`
	TanggalBergabung  time.Time `json:"tanggal_bergabung"`
	AktivitasTerakhir time.Time `json:"aktivitas_terakhir"`
}

type rincianMateri struct {
	IDMateri         uint         `json:"id_materi"`
	Judul            string       `json:"judul"`
	MateriDibaca     bool         `json:"materi_dibaca"`
	AnimasiDibuka    bool         `json:"animasi_dibuka"`
	KuisSelesai      bool         `json:"kuis_selesai"`
	SpesialSelesai   bool         `json:"spesial_selesai"`
	SkorKuis         *skorRingkas `json:"skor_kuis"`
	KetepatanSpesial *int         `json:"ketepatan_spesial"`
}

type statusInput struct {
	IsAktif *bool `json:"is_aktif"`
}

func hitungPersen(selesai, total int) int {
	if total <= 0 {
		return 0
	}
	p := selesai * 100 / total
	if p > 100 {
		return 100
	}
	return p
}

// Memuat ringkasan semua pengguna (atau yang cocok dengan kata cari).
// Mengembalikan juga seluruh baris progres dan jumlah materi, dipakai oleh dashboard.
func muatPenggunaHalaman(cari string, batas, offset int) ([]penggunaRingkas, []models.ProgresMateri, int, error) {
	var jumlahMateri int64
	if err := config.DB.Model(&models.Materi{}).Count(&jumlahMateri).Error; err != nil {
		return nil, nil, 0, err
	}

	q := config.DB.Model(&models.User{}).Order("nama ASC, id_user ASC")
	if cari != "" {
		pola := "%" + cari + "%"
		q = q.Where("nama LIKE ? OR email LIKE ? OR username LIKE ?", pola, pola, pola)
	}

	if batas > 0 {
		q = q.Limit(batas).Offset(offset)
	}

	var users []models.User
	if err := q.Find(&users).Error; err != nil {
		return nil, nil, 0, err
	}

	ids := make([]uint, 0, len(users))
	for _, u := range users {
		ids = append(ids, u.ID)
	}

	var progres []models.ProgresMateri
	aktivitas := map[uint]time.Time{}
	evaluasi := map[uint]*skorRingkas{}

	if len(ids) > 0 {
		if err := config.DB.Where("id_user IN ?", ids).Find(&progres).Error; err != nil {
			return nil, nil, 0, err
		}

		var sesi []models.SesiKuis
		err := config.DB.Select("id_user", "waktu_mulai", "waktu_selesai").
			Where("id_user IN ?", ids).Find(&sesi).Error
		if err != nil {
			return nil, nil, 0, err
		}
		for _, s := range sesi {
			t := s.WaktuMulai
			if s.WaktuSelesai != nil && s.WaktuSelesai.After(t) {
				t = *s.WaktuSelesai
			}
			if t.After(aktivitas[s.UserID]) {
				aktivitas[s.UserID] = t
			}
		}

		// Sesi evaluasi terakhir yang selesai, satu per user
		var terakhir []struct {
			IDUser      uint `gorm:"column:id_user"`
			JumlahBenar int  `gorm:"column:jumlah_benar"`
			JumlahSoal  int  `gorm:"column:jumlah_soal"`
		}
		err = config.DB.Raw(`
			SELECT s.id_user, COALESCE(s.jumlah_benar, 0) AS jumlah_benar, COALESCE(s.jumlah_soal, 0) AS jumlah_soal
			FROM sesi_kuis s
			JOIN (
				SELECT id_user, MAX(id_sesi_kuis) AS id_terakhir
				FROM sesi_kuis
				WHERE tahap = ? AND status = ?
				GROUP BY id_user
			) t ON s.id_sesi_kuis = t.id_terakhir`,
			models.TahapEvaluasi, models.StatusSesiSelesai).Scan(&terakhir).Error
		if err != nil {
			return nil, nil, 0, err
		}
		for _, t := range terakhir {
			evaluasi[t.IDUser] = &skorRingkas{JumlahBenar: t.JumlahBenar, JumlahSoal: t.JumlahSoal}
		}
	}

	perUser := map[uint][]models.ProgresMateri{}
	for _, p := range progres {
		perUser[p.UserID] = append(perUser[p.UserID], p)
	}

	total := int(jumlahMateri) * 4
	hasil := make([]penggunaRingkas, 0, len(users))
	for _, u := range users {
		r := penggunaRingkas{
			ID:               u.ID,
			Nama:             u.Nama,
			Username:         u.Username,
			Email:            u.Email,
			IsAktif:          u.IsAktif,
			TanggalBergabung: u.TanggalBergabung,
			JumlahMateri:     int(jumlahMateri),
			TahapTotal:       total,
			Evaluasi:         evaluasi[u.ID],
		}
		akt := u.TanggalBergabung
		for _, p := range perUser[u.ID] {
			r.TahapSelesai += buatProgresResp(p).TahapSelesai
			if p.KuisSelesai {
				r.KuisSelesai++
			}
			if p.SpesialSelesai {
				r.SpesialSelesai++
			}
			if p.TerakhirDibuka != nil && p.TerakhirDibuka.After(akt) {
				akt = *p.TerakhirDibuka
			}
		}
		if t, ada := aktivitas[u.ID]; ada && t.After(akt) {
			akt = t
		}
		r.Persen = hitungPersen(r.TahapSelesai, total)
		r.AktivitasTerakhir = akt
		hasil = append(hasil, r)
	}
	return hasil, progres, int(jumlahMateri), nil
}

// Mengirim respons 404 atau 500 sendiri kalau gagal.
func cariUser(c *gin.Context, id uint) (models.User, bool) {
	var u models.User
	err := config.DB.First(&u, id).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "pengguna tidak ditemukan"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		}
		return u, false
	}
	return u, true
}

func DaftarPengguna(c *gin.Context) {
	cari := strings.TrimSpace(c.Query("cari"))
	if r := []rune(cari); len(r) > 100 {
		cari = string(r[:100])
	}
	halaman, perHalaman := bacaPaginasi(c.Query("halaman"), c.Query("per_halaman"))

	total, err := hitungPengguna(cari)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	pengguna, _, _, err := muatPenggunaHalaman(cari, perHalaman, (halaman-1)*perHalaman)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"total":         total,
		"halaman":       halaman,
		"per_halaman":   perHalaman,
		"total_halaman": hitungTotalHalaman(total, perHalaman),
		"data":          pengguna,
	})
}

func DetailPengguna(c *gin.Context) {
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	user, ok := cariUser(c, id)
	if !ok {
		return
	}

	var materi []models.Materi
	if err := config.DB.Select("id_materi", "judul").Order("urutan ASC, id_materi ASC").Find(&materi).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	var progres []models.ProgresMateri
	if err := config.DB.Where("id_user = ?", id).Find(&progres).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}
	var sesi []models.SesiKuis
	if err := config.DB.Where("id_user = ?", id).Order("id_sesi_kuis ASC").Find(&sesi).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	peta := map[uint]models.ProgresMateri{}
	aktivitas := user.TanggalBergabung
	tahapSelesai := 0
	for _, p := range progres {
		peta[p.MateriID] = p
		tahapSelesai += buatProgresResp(p).TahapSelesai
		if p.TerakhirDibuka != nil && p.TerakhirDibuka.After(aktivitas) {
			aktivitas = *p.TerakhirDibuka
		}
	}

	// Sesi selesai terakhir per tahap dan materi (urutan menaik, jadi yang terakhir menimpa)
	kuisTerakhir := map[uint]models.SesiKuis{}
	spesialTerakhir := map[uint]models.SesiKuis{}
	var evaluasiTerakhir *models.SesiKuis
	for i := range sesi {
		s := sesi[i]
		t := s.WaktuMulai
		if s.WaktuSelesai != nil && s.WaktuSelesai.After(t) {
			t = *s.WaktuSelesai
		}
		if t.After(aktivitas) {
			aktivitas = t
		}
		if s.Status != models.StatusSesiSelesai {
			continue
		}
		switch s.Tahap {
		case models.TahapKuis:
			if s.MateriID != nil {
				kuisTerakhir[*s.MateriID] = s
			}
		case models.TahapSpesial:
			if s.MateriID != nil {
				spesialTerakhir[*s.MateriID] = s
			}
		case models.TahapEvaluasi:
			evaluasiTerakhir = &sesi[i]
		}
	}

	// Ketepatan Soal Spesial: langkah diterima dibanding semua aksi (diterima + salah)
	idSpesial := make([]uint, 0, len(spesialTerakhir))
	for _, s := range spesialTerakhir {
		idSpesial = append(idSpesial, s.ID)
	}
	diterima := map[uint]int{}
	salah := map[uint]int{}
	if len(idSpesial) > 0 {
		var jawaban []models.JawabanUser
		if err := config.DB.Where("id_sesi_kuis IN ?", idSpesial).Find(&jawaban).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
			return
		}
		for _, j := range jawaban {
			diterima[j.SesiKuisID] += len(bacaLangkahTersimpan(j.JawabanTeks))
			salah[j.SesiKuisID] += j.JumlahSalah
		}
	}

	rincian := make([]rincianMateri, 0, len(materi))
	for _, m := range materi {
		p := peta[m.ID]
		r := rincianMateri{
			IDMateri:       m.ID,
			Judul:          m.Judul,
			MateriDibaca:   p.MateriDibaca,
			AnimasiDibuka:  p.AnimasiDibuka,
			KuisSelesai:    p.KuisSelesai,
			SpesialSelesai: p.SpesialSelesai,
		}
		if s, ada := kuisTerakhir[m.ID]; ada {
			r.SkorKuis = &skorRingkas{JumlahBenar: s.JumlahBenar, JumlahSoal: s.JumlahSoal}
		}
		if s, ada := spesialTerakhir[m.ID]; ada {
			d, x := diterima[s.ID], salah[s.ID]
			if d+x > 0 {
				v := (d*100 + (d+x)/2) / (d + x)
				r.KetepatanSpesial = &v
			}
		}
		rincian = append(rincian, r)
	}

	var skorEvaluasi *skorRingkas
	if evaluasiTerakhir != nil {
		skorEvaluasi = &skorRingkas{JumlahBenar: evaluasiTerakhir.JumlahBenar, JumlahSoal: evaluasiTerakhir.JumlahSoal}
	}

	total := len(materi) * 4
	c.JSON(http.StatusOK, gin.H{
		"pengguna": penggunaDetail{
			ID:                user.ID,
			Nama:              user.Nama,
			Username:          user.Username,
			Email:             user.Email,
			IsAktif:           user.IsAktif,
			TanggalBergabung:  user.TanggalBergabung,
			AktivitasTerakhir: aktivitas,
		},
		"progres": gin.H{
			"tahap_selesai": tahapSelesai,
			"tahap_total":   total,
			"persen":        hitungPersen(tahapSelesai, total),
		},
		"skor_evaluasi":  skorEvaluasi,
		"rincian_materi": rincian,
	})
}

// Menghapus progres, sesi, dan jawaban milik satu user. Akunnya tetap ada.
func ResetProgresPengguna(c *gin.Context) {
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}
	if _, ok := cariUser(c, id); !ok {
		return
	}

	var jawabanDihapus, sesiDihapus, progresDihapus int64
	err := config.DB.Transaction(func(tx *gorm.DB) error {
		sub := tx.Model(&models.SesiKuis{}).Select("id_sesi_kuis").Where("id_user = ?", id)
		r := tx.Where("id_sesi_kuis IN (?)", sub).Delete(&models.JawabanUser{})
		if r.Error != nil {
			return r.Error
		}
		jawabanDihapus = r.RowsAffected

		r = tx.Where("id_user = ?", id).Delete(&models.SesiKuis{})
		if r.Error != nil {
			return r.Error
		}
		sesiDihapus = r.RowsAffected

		r = tx.Where("id_user = ?", id).Delete(&models.ProgresMateri{})
		if r.Error != nil {
			return r.Error
		}
		progresDihapus = r.RowsAffected
		return nil
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal mereset progres"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"pesan":           "progres pengguna direset",
		"jawaban_dihapus": jawabanDihapus,
		"sesi_dihapus":    sesiDihapus,
		"progres_dihapus": progresDihapus,
	})
}

func UbahStatusPengguna(c *gin.Context) {
	id, ok := ambilIDParam(c, "id")
	if !ok {
		return
	}

	var in statusInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data tidak valid", "detail": err.Error()})
		return
	}
	if in.IsAktif == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "is_aktif wajib diisi (true atau false)"})
		return
	}
	if _, ok := cariUser(c, id); !ok {
		return
	}

	// Pakai Update dengan nama kolom: Updates(struct) akan mengabaikan nilai false
	err := config.DB.Model(&models.User{}).Where("id_user = ?", id).Update("is_aktif", *in.IsAktif).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal mengubah status akun"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"pengguna": gin.H{"id_user": id, "is_aktif": *in.IsAktif}})
}