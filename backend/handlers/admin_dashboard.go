package handlers

import (
	"math"
	"net/http"
	"sort"
	"time"

	"rapiin-backend/config"
	"rapiin-backend/models"

	"github.com/gin-gonic/gin"
)

type progresMateriResp struct {
	IDMateri       uint   `json:"id_materi"`
	Judul          string `json:"judul"`
	MateriDibaca   int    `json:"materi_dibaca"`
	AnimasiDibuka  int    `json:"animasi_dibuka"`
	KuisSelesai    int    `json:"kuis_selesai"`
	SpesialSelesai int    `json:"spesial_selesai"`
	TotalSiswa     int    `json:"total_siswa"`
}

type aktivitasResp struct {
	IDUser            uint      `json:"id_user"`
	Nama              string    `json:"nama"`
	Persen            int       `json:"persen"`
	AktivitasTerakhir time.Time `json:"aktivitas_terakhir"`
}

func DashboardAdmin(c *gin.Context) {
	pengguna, progres, jumlahMateri, err := muatPengguna("")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	var materi []models.Materi
	err = config.DB.Select("id_materi", "judul").Order("urutan ASC, id_materi ASC").Find(&materi).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "terjadi kesalahan pada server"})
		return
	}

	totalSiswa := len(pengguna)
	diblokir, totalTahap, selesaiSemua, mengerjakan := 0, 0, 0, 0
	jumlahPersenEval := 0.0
	for _, p := range pengguna {
		if !p.IsAktif {
			diblokir++
		}
		totalTahap += p.TahapSelesai
		if p.TahapTotal > 0 && p.TahapSelesai == p.TahapTotal {
			selesaiSemua++
		}
		if p.Evaluasi != nil && p.Evaluasi.JumlahSoal > 0 {
			mengerjakan++
			jumlahPersenEval += float64(p.Evaluasi.JumlahBenar) * 100 / float64(p.Evaluasi.JumlahSoal)
		}
	}

	rataProgres := 0
	if totalSiswa > 0 && jumlahMateri > 0 {
		rataProgres = totalTahap * 100 / (totalSiswa * jumlahMateri * 4)
	}
	var rataEvaluasi *float64
	if mengerjakan > 0 {
		v := math.Round(jumlahPersenEval/float64(mengerjakan)*10) / 10
		rataEvaluasi = &v
	}

	// Progres per materi: berapa siswa yang sudah menyelesaikan tiap tahap
	perMateri := make([]*progresMateriResp, 0, len(materi))
	indeks := map[uint]*progresMateriResp{}
	for _, m := range materi {
		r := &progresMateriResp{IDMateri: m.ID, Judul: m.Judul, TotalSiswa: totalSiswa}
		perMateri = append(perMateri, r)
		indeks[m.ID] = r
	}
	for _, p := range progres {
		r := indeks[p.MateriID]
		if r == nil {
			continue
		}
		if p.MateriDibaca {
			r.MateriDibaca++
		}
		if p.AnimasiDibuka {
			r.AnimasiDibuka++
		}
		if p.KuisSelesai {
			r.KuisSelesai++
		}
		if p.SpesialSelesai {
			r.SpesialSelesai++
		}
	}

	// Aktivitas terbaru: 10 siswa dengan aktivitas paling baru
	urut := make([]penggunaRingkas, len(pengguna))
	copy(urut, pengguna)
	sort.SliceStable(urut, func(a, b int) bool {
		return urut[a].AktivitasTerakhir.After(urut[b].AktivitasTerakhir)
	})
	if len(urut) > 10 {
		urut = urut[:10]
	}
	aktivitas := make([]aktivitasResp, 0, len(urut))
	for _, p := range urut {
		aktivitas = append(aktivitas, aktivitasResp{
			IDUser: p.ID, Nama: p.Nama, Persen: p.Persen, AktivitasTerakhir: p.AktivitasTerakhir,
		})
	}

	c.JSON(http.StatusOK, gin.H{
		"ringkasan": gin.H{
			"total_siswa":                totalSiswa,
			"siswa_diblokir":             diblokir,
			"jumlah_materi":              jumlahMateri,
			"rata_rata_progres":          rataProgres,
			"selesai_semua_materi":       selesaiSemua,
			"siswa_mengerjakan_evaluasi": mengerjakan,
			"rata_rata_skor_evaluasi":    rataEvaluasi,
		},
		"progres_per_materi": perMateri,
		"aktivitas_terbaru":  aktivitas,
	})
}