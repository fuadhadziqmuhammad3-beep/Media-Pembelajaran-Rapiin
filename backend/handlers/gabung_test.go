package handlers

import (
	"encoding/json"
	"reflect"
	"testing"

	"rapiin-backend/algoritma"
)

func TestInfoGabung(t *testing.T) {
	m, _ := algoritma.Cari("merge_sort")
	ls := m.HitungLangkah([]int{5, 1, 3, 12, 10}, "naik")

	// Dua langkah terakhir adalah penggabungan 4 (kiri [1 5], kanan [3 10 12])
	if got := infoGabung(ls, len(ls)); got != nil {
		t.Fatal("setelah langkah terakhir harus nil")
	}
	a := infoGabung(ls, 3) // langkah pertama penggabungan 4
	if a.Penggabungan != 4 || a.TotalPenggabungan != 4 || len(a.Hasil) != 0 {
		t.Fatalf("awal penggabungan salah: %+v", a)
	}
	if !reflect.DeepEqual(a.Kiri, []int{1, 5}) || !reflect.DeepEqual(a.Kanan, []int{3, 10, 12}) {
		t.Fatalf("isi bagian salah: %+v", a)
	}
	b := infoGabung(ls, 4) // setelah mengambil 1
	if !reflect.DeepEqual(b.Hasil, []int{1}) {
		t.Fatalf("hasil sementara salah: %+v", b)
	}
	c := infoGabung(ls, 5)
	if !reflect.DeepEqual(c.Hasil, []int{1, 3}) {
		t.Fatalf("hasil sementara salah: %+v", c)
	}
	// Awal penggabungan baru tidak boleh membawa hasil penggabungan sebelumnya
	if d := infoGabung(ls, 1); d.Penggabungan != 2 || len(d.Hasil) != 0 {
		t.Fatalf("penggabungan baru harus mulai kosong: %+v", d)
	}

	// Algoritma lain tidak punya info gabung
	bm, _ := algoritma.Cari("bubble_sort")
	if infoGabung(bm.HitungLangkah([]int{3, 1, 2, 4}, "naik"), 0) != nil {
		t.Fatal("bubble sort tidak boleh punya info gabung")
	}

	j, _ := json.Marshal(a)
	t.Log(string(j))
}
