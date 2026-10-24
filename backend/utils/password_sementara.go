package utils

import (
	"crypto/rand"
	"math/big"
)

// Tanpa huruf/angka yang mirip (0 O o 1 l I) supaya mudah disalin dan dibaca.
const hurufPasswordSementara = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"

// Membuat kata sandi acak yang aman (crypto/rand, bukan math/rand).
func GeneratePasswordSementara(panjang int) (string, error) {
	if panjang < 8 {
		panjang = 8
	}
	maks := big.NewInt(int64(len(hurufPasswordSementara)))
	hasil := make([]byte, panjang)
	for i := range hasil {
		n, err := rand.Int(rand.Reader, maks)
		if err != nil {
			return "", err
		}
		hasil[i] = hurufPasswordSementara[n.Int64()]
	}
	return string(hasil), nil
}
