package main

import (
	"log"
	"net/http"
	"os"
	"strings"

	"rapiin-backend/config"
	"rapiin-backend/handlers"
	"rapiin-backend/middleware"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

// Alamat frontend yang boleh memanggil API, diambil dari FRONTEND_ORIGIN di .env
func daftarOrigin() []string {
	mentah := os.Getenv("FRONTEND_ORIGIN")
	if strings.TrimSpace(mentah) == "" {
		mentah = "http://localhost:5173"
	}
	var hasil []string
	for _, o := range strings.Split(mentah, ",") {
		if o = strings.TrimSpace(o); o != "" {
			hasil = append(hasil, strings.TrimRight(o, "/"))
		}
	}
	return hasil
}

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println("File .env tidak ada, memakai environment dari sistem")
	}
	if len(os.Getenv("JWT_SECRET")) < 32 {
		log.Fatal("JWT_SECRET harus diisi, minimal 32 karakter")
	}
	if mode := strings.TrimSpace(os.Getenv("GIN_MODE")); mode != "" {
		gin.SetMode(mode)
	}

	config.ConnectDatabase()
	config.SeedAdmin()
	config.SeedFormEvaluasi()

	r := gin.Default()

	// Tidak ada proxy di depan server ini; alamat klien diambil langsung dari koneksi
	if err := r.SetTrustedProxies(nil); err != nil {
		log.Fatal("Gagal mengatur proxy tepercaya: ", err)
	}
	r.Use(middleware.CORS(daftarOrigin()))
	r.Use(middleware.BatasBody(1 << 20)) // 1 MB untuk permintaan JSON

	// Gambar materi dilayani dari folder uploads
	r.Static("/uploads", "./uploads")

	r.GET("/ping", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"message": "Backend RAPIIN berjalan"})
	})

	api := r.Group("/api")
	{
		auth := api.Group("/auth")
		auth.POST("/register", handlers.Register)
		auth.POST("/login", handlers.Login)
		auth.GET("/me", middleware.AuthRequired(), handlers.Me)
		auth.PUT("/password", middleware.AuthRequired(), handlers.GantiPassword)
		auth.POST("/lupa-password", handlers.LupaPassword)
		auth.POST("/reset-password", handlers.ResetPasswordDenganToken)

		api.POST("/algoritma/:nama/simulasi", middleware.AuthRequired(), handlers.SimulasiAlgoritma)

		// Khusus user
		user := api.Group("", middleware.AuthRequired(), middleware.UserOnly())
		user.GET("/materi", handlers.DaftarMateri)
		user.GET("/materi/:id", handlers.DetailMateri)
		user.POST("/materi/:id/progres/:tahap", handlers.TandaiTahap)
		user.GET("/progres", handlers.RingkasanProgres)

		user.POST("/materi/:id/kuis/mulai", handlers.MulaiKuis)
		user.GET("/materi/:id/kuis/terakhir", handlers.KuisTerakhir)
		user.GET("/sesi/:id", handlers.DetailSesi)
		user.POST("/sesi/:id/soal/:id_soal/jawab", handlers.JawabSoal)
		user.POST("/sesi/:id/selesai", handlers.SelesaiSesi)
		user.GET("/sesi/:id/pembahasan", handlers.PembahasanSesi)

		user.POST("/materi/:id/spesial/mulai", handlers.MulaiSpesial)
		user.GET("/materi/:id/spesial/terakhir", handlers.SpesialTerakhir)
		user.POST("/sesi/:id/soal/:id_soal/langkah", handlers.LangkahSpesial)
		user.POST("/sesi/:id/soal/:id_soal/petunjuk", handlers.PetunjukSpesial)

		user.GET("/evaluasi/status", handlers.StatusEvaluasi)
		user.POST("/evaluasi/mulai", handlers.MulaiEvaluasi)
		user.GET("/evaluasi/terakhir", handlers.EvaluasiTerakhir)

		// Khusus admin
		admin := api.Group("/admin", middleware.AuthRequired(), middleware.AdminOnly())
		admin.GET("/admins", handlers.DaftarAdmin)
		admin.POST("/admins", handlers.TambahAdmin)
		admin.GET("/algoritma", handlers.DaftarAlgoritma)

		admin.GET("/materi", handlers.DaftarMateriAdmin)
		admin.POST("/materi", handlers.TambahMateri)
		admin.GET("/materi/:id", handlers.DetailMateriAdmin)
		admin.PUT("/materi/:id", handlers.UbahMateri)
		admin.DELETE("/materi/:id", handlers.HapusMateri)
		admin.POST("/materi/:id/gambar", handlers.UnggahGambarMateri)
		admin.DELETE("/materi/:id/gambar/:id_gambar", handlers.HapusGambarMateri)

		admin.GET("/materi/:id/form", handlers.DaftarFormMateri)
		admin.POST("/materi/:id/form", handlers.TambahForm)
		admin.GET("/evaluasi/form", handlers.DetailFormEvaluasi)
		admin.GET("/form/:id", handlers.DetailForm)
		admin.PUT("/form/:id", handlers.UbahForm)
		admin.DELETE("/form/:id", handlers.HapusForm)
		admin.POST("/form/:id/soal", handlers.TambahSoal)
		admin.GET("/soal/:id", handlers.DetailSoal)
		admin.PUT("/soal/:id", handlers.UbahSoal)
		admin.DELETE("/soal/:id", handlers.HapusSoal)
		admin.POST("/soal/:id/gambar", handlers.UnggahGambarSoal)
		admin.DELETE("/soal/:id/gambar", handlers.HapusGambarSoal)

		admin.GET("/dashboard", handlers.DashboardAdmin)
		admin.GET("/pengguna", handlers.DaftarPengguna)
		admin.GET("/pengguna/:id", handlers.DetailPengguna)
		admin.POST("/pengguna/:id/reset-progres", handlers.ResetProgresPengguna)
		admin.PATCH("/pengguna/:id/status", handlers.UbahStatusPengguna)
		admin.PUT("/pengguna/:id/password", handlers.ResetPasswordPengguna)
	}

	port := strings.TrimSpace(os.Getenv("PORT"))
	if port == "" {
		port = "8080"
	}
	if err := r.Run(":" + port); err != nil {
		log.Fatal(err)
	}
}