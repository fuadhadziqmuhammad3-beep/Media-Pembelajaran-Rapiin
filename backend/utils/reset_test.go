package utils

import (
	"strings"
	"testing"
	"time"
)

func TestBuatTokenReset(t *testing.T) {
	lihat := map[string]bool{}
	for i := 0; i < 200; i++ {
		tok, h, err := BuatTokenReset()
		if err != nil {
			t.Fatal(err)
		}
		if len(tok) != 64 || len(h) != 64 {
			t.Fatalf("panjang token=%d hash=%d, want 64", len(tok), len(h))
		}
		if tok == h {
			t.Fatal("hash tidak boleh sama dengan token")
		}
		if HashTokenReset(tok) != h {
			t.Fatal("hash tidak konsisten")
		}
		lihat[tok] = true
	}
	if len(lihat) != 200 {
		t.Fatalf("token kembar: %d unik dari 200", len(lihat))
	}
}

func TestMasaBerlakuReset(t *testing.T) {
	kasus := map[string]time.Duration{
		"": 30 * time.Minute, "abc": 30 * time.Minute, "-5": 30 * time.Minute,
		"0": 30 * time.Minute, "99999": 30 * time.Minute, "10": 10 * time.Minute, "1440": 1440 * time.Minute,
	}
	for in, want := range kasus {
		t.Setenv("RESET_TOKEN_MENIT", in)
		if got := MasaBerlakuReset(); got != want {
			t.Errorf("RESET_TOKEN_MENIT=%q -> %v, want %v", in, got, want)
		}
	}
}

func TestTautanReset(t *testing.T) {
	t.Setenv("FRONTEND_URL", "")
	if got := BasisTautanFrontend(); got != "http://localhost:5173" {
		t.Errorf("basis bawaan salah: %s", got)
	}
	t.Setenv("FRONTEND_URL", "https://rapiin.example/")
	if got := BasisTautanFrontend(); got != "https://rapiin.example" {
		t.Errorf("basis harus tanpa garis miring akhir: %s", got)
	}
	if got := TautanReset("https://x.id/", "abc"); got != "https://x.id/reset-password?token=abc" {
		t.Errorf("tautan salah: %s", got)
	}
}

func TestSusunEmail(t *testing.T) {
	b := string(SusunEmail("A <a@x.id>", "b@y.id", "Pemulihan ✓", "baris1\nbaris2"))
	for _, h := range []string{"From: A <a@x.id>\r\n", "To: b@y.id\r\n", "MIME-Version: 1.0\r\n", "charset=UTF-8\r\n", "\r\n\r\nbaris1\r\nbaris2"} {
		if !strings.Contains(b, h) {
			t.Errorf("email tidak memuat %q:\n%s", h, b)
		}
	}
	if !strings.Contains(b, "Subject: =?utf-8?q?") {
		t.Errorf("subjek non-ASCII harus di-encode:\n%s", b)
	}
}

func TestKirimEmailModePengembangan(t *testing.T) {
	t.Setenv("SMTP_HOST", "")
	if err := KirimEmail("siswa@contoh.id", "Uji", "isi"); err != nil {
		t.Fatalf("mode pengembangan harus sukses: %v", err)
	}
	if err := KirimEmail("bukan-email", "Uji", "isi"); err == nil {
		t.Error("alamat tujuan tidak valid harus ditolak")
	}
	if err := KirimEmail("a@b.id", "Uji\r\nBcc: x@y.id", "isi"); err == nil {
		t.Error("subjek dengan CRLF (header injection) harus ditolak")
	}
}
