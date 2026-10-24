package handlers

import "testing"

func TestBacaPaginasi(t *testing.T) {
	kasus := []struct {
		h, p         string
		wantH, wantP int
	}{
		{"", "", 1, 10},
		{"3", "25", 3, 25},
		{"0", "0", 1, 10},
		{"-2", "-5", 1, 10},
		{"abc", "xyz", 1, 10},
		{"2", "500", 2, 100},
		{"99999999999", "10", 1000000, 10},
	}
	for _, k := range kasus {
		h, p := bacaPaginasi(k.h, k.p)
		if h != k.wantH || p != k.wantP {
			t.Errorf("bacaPaginasi(%q,%q) = %d,%d; want %d,%d", k.h, k.p, h, p, k.wantH, k.wantP)
		}
	}
}

func TestHitungTotalHalaman(t *testing.T) {
	kasus := [][3]int{{0, 10, 0}, {1, 10, 1}, {10, 10, 1}, {11, 10, 2}, {95, 10, 10}, {5, 0, 0}}
	for _, k := range kasus {
		if g := hitungTotalHalaman(k[0], k[1]); g != k[2] {
			t.Errorf("hitungTotalHalaman(%d,%d) = %d; want %d", k[0], k[1], g, k[2])
		}
	}
}
