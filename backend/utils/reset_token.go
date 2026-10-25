package utils

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"
)

// Membuat token acak 32 byte (64 karakter heksadesimal) beserta hash-nya.
// Token dikirim ke email pengguna; hash-nya yang disimpan di database.
func BuatTokenReset() (token, hash string, err error) {
	b := make([]byte, 32)
	if _, err = rand.Read(b); err != nil {
		return "", "", err
	}
	token = hex.EncodeToString(b)
	return token, HashTokenReset(token), nil
}

func HashTokenReset(token string) string {
	h := sha256.Sum256([]byte(token))
	return hex.EncodeToString(h[:])
}

// Masa berlaku token dalam menit dari RESET_TOKEN_MENIT (bawaan 30, maksimum 1440).
func MasaBerlakuReset() time.Duration {
	menit, err := strconv.Atoi(strings.TrimSpace(os.Getenv("RESET_TOKEN_MENIT")))
	if err != nil || menit <= 0 || menit > 1440 {
		menit = 30
	}
	return time.Duration(menit) * time.Minute
}

// Alamat dasar frontend untuk tautan di email (FRONTEND_URL, bawaan http://localhost:5173).
func BasisTautanFrontend() string {
	v := strings.TrimSpace(os.Getenv("FRONTEND_URL"))
	if v == "" {
		v = "http://localhost:5173"
	}
	return strings.TrimRight(v, "/")
}

func TautanReset(basis, token string) string {
	return strings.TrimRight(basis, "/") + "/reset-password?token=" + url.QueryEscape(token)
}
