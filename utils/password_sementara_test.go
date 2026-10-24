package utils

import (
	"strings"
	"testing"
)

func TestGeneratePasswordSementara(t *testing.T) {
	lihat := map[string]bool{}
	for i := 0; i < 500; i++ {
		p, err := GeneratePasswordSementara(10)
		if err != nil {
			t.Fatal(err)
		}
		if len(p) != 10 {
			t.Fatalf("panjang %d, want 10", len(p))
		}
		for _, r := range p {
			if !strings.ContainsRune(hurufPasswordSementara, r) {
				t.Fatalf("karakter tak terduga %q", r)
			}
		}
		lihat[p] = true
	}
	if len(lihat) < 499 {
		t.Fatalf("terlalu banyak yang kembar: %d unik dari 500", len(lihat))
	}
	if p, _ := GeneratePasswordSementara(3); len(p) != 8 {
		t.Fatalf("panjang minimum harus 8, dapat %d", len(p))
	}
}
