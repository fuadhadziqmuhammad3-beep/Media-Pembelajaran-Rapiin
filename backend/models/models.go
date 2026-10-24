package models

import "time"

const (
	TahapKuis     = "kuis"
	TahapSpesial  = "spesial"
	TahapEvaluasi = "evaluasi"

	TipeFillBlank = "fill_blank"
	TipeDragDrop  = "drag_drop"

	ArahNaik  = "naik"
	ArahTurun = "turun"

	StatusJawabanBelum = "belum"
	StatusJawabanBenar = "benar"
	StatusJawabanGagal = "gagal"

	StatusSesiBerlangsung = "berlangsung"
	StatusSesiSelesai     = "selesai"

	// Aturan poin Soal Spesial (tidak disimpan di database)
	PoinSoalSpesial = 100
	PoinPerPetunjuk = 5
)

type Admin struct {
	ID       uint   `gorm:"column:id_admin;primaryKey;autoIncrement" json:"id_admin"`
	Nama     string `gorm:"column:nama;size:100;not null" json:"nama"`
	Username string `gorm:"column:username;size:50;uniqueIndex;not null" json:"username"`
	Email    string `gorm:"column:email;size:100;uniqueIndex;not null" json:"email"`
	Password string `gorm:"column:password;size:255;not null" json:"-"`
}

type User struct {
	ID               uint      `gorm:"column:id_user;primaryKey;autoIncrement" json:"id_user"`
	Nama             string    `gorm:"column:nama;size:100;not null" json:"nama"`
	Username         string    `gorm:"column:username;size:50;uniqueIndex;not null" json:"username"`
	Email            string    `gorm:"column:email;size:100;uniqueIndex;not null" json:"email"`
	Password         string    `gorm:"column:password;size:255;not null" json:"-"`
	TanggalBergabung time.Time `gorm:"column:tanggal_bergabung;autoCreateTime" json:"tanggal_bergabung"`
	// Catatan: untuk memblokir, pakai db.Model(&u).Update("is_aktif", false).
	// Updates(User{IsAktif: false}) akan mengabaikan nilai false (zero value).
	IsAktif bool `gorm:"column:is_aktif;not null;default:true" json:"is_aktif"`
}

type Materi struct {
	ID                 uint      `gorm:"column:id_materi;primaryKey;autoIncrement" json:"id_materi"`
	AdminID            uint      `gorm:"column:id_admin;not null" json:"id_admin"`
	Judul              string    `gorm:"column:judul;size:200;not null" json:"judul"`
	IsiMateri          string    `gorm:"column:isi_materi;type:longtext;not null" json:"isi_materi"`
	Algoritma          string    `gorm:"column:algoritma;size:50;not null" json:"algoritma"`
	Urutan             int       `gorm:"column:urutan;not null" json:"urutan"`
	PertanyaanPemantik *string   `gorm:"column:pertanyaan_pemantik;type:text" json:"pertanyaan_pemantik"`
	PetunjukPemantik   *string   `gorm:"column:petunjuk_pemantik;type:text" json:"petunjuk_pemantik"`
	PetunjukPengerjaan *string   `gorm:"column:petunjuk_pengerjaan;type:text" json:"petunjuk_pengerjaan"`
	TanggalDibuat      time.Time `gorm:"column:tanggal_dibuat;autoCreateTime" json:"tanggal_dibuat"`

	Admin        Admin          `json:"admin"`
	GambarMateri []GambarMateri `gorm:"foreignKey:MateriID" json:"gambar_materi,omitempty"`
}

type GambarMateri struct {
	ID       uint   `gorm:"column:id_gambar;primaryKey;autoIncrement" json:"id_gambar"`
	MateriID uint   `gorm:"column:id_materi;not null" json:"id_materi"`
	NamaFile string `gorm:"column:nama_file;size:255;not null" json:"nama_file"`
	Urutan   int    `gorm:"column:urutan;not null" json:"urutan"`
}

type FormSoal struct {
	ID            uint      `gorm:"column:id_form;primaryKey;autoIncrement" json:"id_form"`
	AdminID       uint      `gorm:"column:id_admin;not null" json:"id_admin"`
	MateriID      *uint     `gorm:"column:id_materi;uniqueIndex:idx_form_materi_tahap" json:"id_materi"`
	Tahap         string    `gorm:"column:tahap;size:20;not null;uniqueIndex:idx_form_materi_tahap" json:"tahap"`
	TipeSoal      string    `gorm:"column:tipe_soal;size:20;not null" json:"tipe_soal"`
	JumlahTampil  int       `gorm:"column:jumlah_tampil;not null" json:"jumlah_tampil"`
	TanggalDibuat time.Time `gorm:"column:tanggal_dibuat;autoCreateTime" json:"tanggal_dibuat"`

	Admin  Admin   `json:"admin"`
	Materi *Materi `json:"materi,omitempty"`
	Soal   []Soal  `gorm:"foreignKey:FormID" json:"soal,omitempty"`
}

type Soal struct {
	ID         uint    `gorm:"column:id_soal;primaryKey;autoIncrement" json:"id_soal"`
	FormID     uint    `gorm:"column:id_form;not null" json:"id_form"`
	MateriID   uint    `gorm:"column:id_materi;not null" json:"id_materi"`
	NomorUrut  int     `gorm:"column:nomor_urut;not null" json:"nomor_urut"`
	Pertanyaan string  `gorm:"column:pertanyaan;type:text;not null" json:"pertanyaan"`
	Gambar     *string `gorm:"column:gambar;size:255" json:"gambar"`
	Pembahasan *string `gorm:"column:pembahasan;type:text" json:"pembahasan"`
	BatasSalah int     `gorm:"column:batas_salah;not null;default:3" json:"batas_salah"`

	// Khusus fill_blank
	KodeSoal *string `gorm:"column:kode_soal;type:text" json:"kode_soal"`

	// Khusus drag_drop (data_awal berisi JSON, misalnya [5,2,8,1])
	ArahUrutan *string `gorm:"column:arah_urutan;size:10" json:"arah_urutan"`
	DataAwal   *string `gorm:"column:data_awal;type:text" json:"data_awal"`

	Materi       Materi         `json:"-"`
	KunciJawaban []KunciJawaban `gorm:"foreignKey:SoalID" json:"kunci_jawaban,omitempty"`
}

type KunciJawaban struct {
	ID          uint   `gorm:"column:id_kunci;primaryKey;autoIncrement" json:"id_kunci"`
	SoalID      uint   `gorm:"column:id_soal;not null" json:"id_soal"`
	NomorKosong int    `gorm:"column:nomor_kosong;not null" json:"nomor_kosong"`
	IsiJawaban  string `gorm:"column:isi_jawaban;size:255;not null" json:"isi_jawaban"`
}

type SesiKuis struct {
	ID              uint       `gorm:"column:id_sesi_kuis;primaryKey;autoIncrement" json:"id_sesi_kuis"`
	UserID          uint       `gorm:"column:id_user;not null" json:"id_user"`
	MateriID        *uint      `gorm:"column:id_materi" json:"id_materi"`
	Tahap           string     `gorm:"column:tahap;size:20;not null" json:"tahap"`
	WaktuMulai      time.Time  `gorm:"column:waktu_mulai;not null" json:"waktu_mulai"`
	WaktuSelesai    *time.Time `gorm:"column:waktu_selesai" json:"waktu_selesai"`
	TotalWaktuDetik int        `gorm:"column:total_waktu_detik" json:"total_waktu_detik"`
	TotalPoint      int        `gorm:"column:total_point" json:"total_point"`
	Status          string     `gorm:"column:status;size:20;not null;default:berlangsung" json:"status"`
	JumlahSoal      int        `gorm:"column:jumlah_soal" json:"jumlah_soal"`
	JumlahBenar     int        `gorm:"column:jumlah_benar" json:"jumlah_benar"`

	User        User          `json:"-"`
	Materi      *Materi       `json:"materi,omitempty"`
	JawabanUser []JawabanUser `gorm:"foreignKey:SesiKuisID" json:"jawaban_user,omitempty"`
}

type JawabanUser struct {
	ID             uint       `gorm:"column:id_jawaban;primaryKey;autoIncrement" json:"id_jawaban"`
	SesiKuisID     uint       `gorm:"column:id_sesi_kuis;not null;uniqueIndex:idx_sesi_soal" json:"id_sesi_kuis"`
	SoalID         uint       `gorm:"column:id_soal;not null;uniqueIndex:idx_sesi_soal" json:"id_soal"`
	Status         string     `gorm:"column:status;size:20;not null;default:belum" json:"status"`
	JumlahSalah    int        `gorm:"column:jumlah_salah;not null;default:0" json:"jumlah_salah"`
	JumlahPetunjuk int        `gorm:"column:jumlah_petunjuk;not null;default:0" json:"jumlah_petunjuk"`
	JawabanTeks    *string    `gorm:"column:jawaban_teks;type:text" json:"jawaban_teks"`
	WaktuJawab     *time.Time `gorm:"column:waktu_jawab" json:"waktu_jawab"`
	PointDidapat   int        `gorm:"column:point_didapat;not null;default:0" json:"point_didapat"`

	Soal Soal `json:"soal"`
}

type ProgresMateri struct {
	ID             uint       `gorm:"column:id_progres_materi;primaryKey;autoIncrement" json:"id_progres_materi"`
	UserID         uint       `gorm:"column:id_user;not null;uniqueIndex:idx_user_materi" json:"id_user"`
	MateriID       uint       `gorm:"column:id_materi;not null;uniqueIndex:idx_user_materi" json:"id_materi"`
	MateriDibaca   bool       `gorm:"column:materi_dibaca;not null;default:false" json:"materi_dibaca"`
	AnimasiDibuka  bool       `gorm:"column:animasi_dibuka;not null;default:false" json:"animasi_dibuka"`
	KuisSelesai    bool       `gorm:"column:kuis_selesai;not null;default:false" json:"kuis_selesai"`
	SpesialSelesai bool       `gorm:"column:spesial_selesai;not null;default:false" json:"spesial_selesai"`
	TerakhirDibuka *time.Time `gorm:"column:terakhir_dibuka" json:"terakhir_dibuka"`

	User   User   `json:"-"`
	Materi Materi `json:"materi"`
}