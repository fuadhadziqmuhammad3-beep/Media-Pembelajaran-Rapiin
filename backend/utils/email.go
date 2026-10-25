package utils

import (
	"errors"
	"log"
	"mime"
	"net/mail"
	"net/smtp"
	"os"
	"strings"
	"time"
)

// Merakit pesan teks UTF-8 lengkap dengan header. Baris baru dibuat CRLF sesuai standar email.
func SusunEmail(dari, ke, subjek, isi string) []byte {
	isi = strings.ReplaceAll(isi, "\r\n", "\n")
	isi = strings.ReplaceAll(isi, "\n", "\r\n")

	var b strings.Builder
	b.WriteString("From: " + dari + "\r\n")
	b.WriteString("To: " + ke + "\r\n")
	b.WriteString("Subject: " + mime.QEncoding.Encode("utf-8", subjek) + "\r\n")
	b.WriteString("Date: " + time.Now().Format(time.RFC1123Z) + "\r\n")
	b.WriteString("MIME-Version: 1.0\r\n")
	b.WriteString("Content-Type: text/plain; charset=UTF-8\r\n")
	b.WriteString("Content-Transfer-Encoding: 8bit\r\n")
	b.WriteString("\r\n")
	b.WriteString(isi)
	return []byte(b.String())
}

// Mengirim email lewat SMTP (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM).
// Bila SMTP_HOST kosong (mode pengembangan), isi email hanya dicetak ke log server.
func KirimEmail(ke, subjek, isi string) error {
	if strings.ContainsAny(subjek, "\r\n") {
		return errors.New("subjek email tidak valid")
	}
	alamatKe, err := mail.ParseAddress(ke)
	if err != nil {
		return err
	}

	host := strings.TrimSpace(os.Getenv("SMTP_HOST"))
	if host == "" {
		log.Printf("[EMAIL MODE PENGEMBANGAN] ke=%s subjek=%q\n%s", alamatKe.Address, subjek, isi)
		return nil
	}

	port := strings.TrimSpace(os.Getenv("SMTP_PORT"))
	if port == "" {
		port = "587"
	}
	user := strings.TrimSpace(os.Getenv("SMTP_USER"))
	sandi := os.Getenv("SMTP_PASSWORD")
	dari := strings.TrimSpace(os.Getenv("SMTP_FROM"))
	if dari == "" {
		dari = user
	}
	alamatDari, err := mail.ParseAddress(dari)
	if err != nil {
		return errors.New("SMTP_FROM atau SMTP_USER tidak valid: " + err.Error())
	}

	var auth smtp.Auth
	if user != "" {
		auth = smtp.PlainAuth("", user, sandi, host)
	}
	pesan := SusunEmail(alamatDari.String(), alamatKe.String(), subjek, isi)
	return smtp.SendMail(host+":"+port, auth, alamatDari.Address, []string{alamatKe.Address}, pesan)
}
