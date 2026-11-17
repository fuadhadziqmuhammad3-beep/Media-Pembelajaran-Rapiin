import { useCallback, useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import {
  daftarMateriAdmin, detailMateriAdmin, hapusGambarMateri, hapusMateri, pesanGalat, tambahMateri, ubahMateri, unggahGambarMateri, urlBackend,
} from "../../services/api";
import type { Materi, MateriInput } from "../../types/api";
import "./Admin.css";

const ALGORITMA = [
  ["bubble_sort", "Bubble Sort"],
  ["selection_sort", "Selection Sort"],
  ["merge_sort", "Merge Sort"],
  ["quick_sort", "Quick Sort"],
] as const;

interface Borang {
  judul: string;
  algoritma: string;
  urutan: string;
  isi_materi: string;
  pertanyaan_pemantik: string;
  petunjuk_pemantik: string;
  petunjuk_pengerjaan: string;
}
const KOSONG: Borang = { judul: "", algoritma: "bubble_sort", urutan: "1", isi_materi: "", pertanyaan_pemantik: "", petunjuk_pemantik: "", petunjuk_pengerjaan: "" };

/** Teks kosong dikirim sebagai null supaya kolom opsional benar-benar kosong. */
const opsional = (t: string): string | null => (t.trim() === "" ? null : t.trim());

function dariMateri(m: Materi): Borang {
  return {
    judul: m.judul,
    algoritma: m.algoritma,
    urutan: String(m.urutan),
    isi_materi: m.isi_materi ?? "",
    pertanyaan_pemantik: m.pertanyaan_pemantik ?? "",
    petunjuk_pemantik: m.petunjuk_pemantik ?? "",
    petunjuk_pengerjaan: m.petunjuk_pengerjaan ?? "",
  };
}

export default function AdminMateri() {
  const [daftar, setDaftar] = useState<Materi[] | null>(null);
  const [editor, setEditor] = useState<{ id: number | null; materi: Materi | null } | null>(null);
  const [borang, setBorang] = useState<Borang>(KOSONG);
  const [galat, setGalat] = useState("");
  const [info, setInfo] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const muat = useCallback(async () => {
    try {
      setDaftar((await daftarMateriAdmin()).data);
    } catch (e) {
      setGalat(pesanGalat(e));
    }
  }, []);
  useEffect(() => { void muat(); }, [muat]);

  function ubahKolom<K extends keyof Borang>(k: K, v: Borang[K]) {
    setBorang((b) => ({ ...b, [k]: v }));
  }

  function bukaTambah() {
    const urutan = (daftar ?? []).reduce((m, x) => Math.max(m, x.urutan), 0) + 1;
    setBorang({ ...KOSONG, urutan: String(urutan) });
    setEditor({ id: null, materi: null });
    setGalat("");
    setInfo("");
  }

  async function bukaUbah(id: number) {
    setGalat("");
    setInfo("");
    try {
      const { materi } = await detailMateriAdmin(id);
      setBorang(dariMateri(materi));
      setEditor({ id, materi });
    } catch (e) {
      setGalat(pesanGalat(e));
    }
  }

  async function simpan(e: FormEvent) {
    e.preventDefault();
    const urutan = Number(borang.urutan);
    if (!Number.isInteger(urutan) || urutan < 1) {
      setGalat("Urutan harus bilangan bulat minimal 1.");
      return;
    }
    const input: MateriInput = {
      judul: borang.judul.trim(),
      isi_materi: borang.isi_materi.trim(),
      algoritma: borang.algoritma,
      urutan,
      pertanyaan_pemantik: opsional(borang.pertanyaan_pemantik),
      petunjuk_pemantik: opsional(borang.petunjuk_pemantik),
      petunjuk_pengerjaan: opsional(borang.petunjuk_pengerjaan),
    };
    if (!input.judul || !input.isi_materi) {
      setGalat("Judul dan isi materi wajib diisi.");
      return;
    }
    setSibuk(true);
    setGalat("");
    setInfo("");
    try {
      const { materi } = editor?.id ? await ubahMateri(editor.id, input) : await tambahMateri(input);
      setEditor({ id: materi.id_materi, materi });
      setBorang(dariMateri(materi));
      setInfo(editor?.id ? "Perubahan disimpan." : "Materi ditambahkan. Kamu bisa menambah gambar di bawah.");
      await muat();
    } catch (err) {
      setGalat(pesanGalat(err));
    } finally {
      setSibuk(false);
    }
  }

  async function hapus(m: Materi) {
    if (!window.confirm(`Hapus materi "${m.judul}"? Materi yang sudah dipakai soal, sesi, atau progres siswa tidak bisa dihapus.`)) return;
    setGalat("");
    setInfo("");
    try {
      await hapusMateri(m.id_materi);
      if (editor?.id === m.id_materi) setEditor(null);
      setInfo(`Materi "${m.judul}" dihapus.`);
      await muat();
    } catch (e) {
      setGalat(pesanGalat(e));
    }
  }

  async function segarkanEditor(id: number) {
    const { materi } = await detailMateriAdmin(id);
    setEditor({ id, materi });
    await muat();
  }

  async function unggah(ev: ChangeEvent<HTMLInputElement>) {
    const berkas = ev.target.files?.[0];
    ev.target.value = "";
    if (!berkas || !editor?.id) return;
    setSibuk(true);
    setGalat("");
    try {
      await unggahGambarMateri(editor.id, berkas);
      await segarkanEditor(editor.id);
    } catch (e) {
      setGalat(pesanGalat(e));
    } finally {
      setSibuk(false);
    }
  }

  async function hapusGambar(idGambar: number) {
    if (!editor?.id || !window.confirm("Hapus gambar ini?")) return;
    setGalat("");
    try {
      await hapusGambarMateri(editor.id, idGambar);
      await segarkanEditor(editor.id);
    } catch (e) {
      setGalat(pesanGalat(e));
    }
  }

  const gambar = editor?.materi ? [...editor.materi.gambar].sort((a, b) => a.urutan - b.urutan) : [];

  return (
    <div className="adm-hal">
      <h1>Materi</h1>
      <p className="sub" style={{ marginTop: -10 }}>Kelola materi pembelajaran.</p>

      {galat && <p className="galat" role="alert">{galat}</p>}
      {info && <p className="ok-pesan">{info}</p>}

      {editor && (
        <form className="card borang" onSubmit={(e) => void simpan(e)}>
          <h2>{editor.id ? "Ubah materi" : "Tambah materi"}</h2>
          <div className="baris2">
            <label>Judul<input value={borang.judul} maxLength={200} onChange={(e) => ubahKolom("judul", e.target.value)} /></label>
            <label>Algoritma
              <select value={borang.algoritma} onChange={(e) => ubahKolom("algoritma", e.target.value)}>
                {ALGORITMA.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </select>
            </label>
            <label>Urutan<input type="number" min={1} value={borang.urutan} onChange={(e) => ubahKolom("urutan", e.target.value)} /></label>
          </div>
          <label>Isi materi<textarea className="panjang" value={borang.isi_materi} onChange={(e) => ubahKolom("isi_materi", e.target.value)} /></label>
          <label>Pertanyaan pemantik <small>(opsional)</small><textarea value={borang.pertanyaan_pemantik} onChange={(e) => ubahKolom("pertanyaan_pemantik", e.target.value)} /></label>
          <label>Petunjuk pemantik <small>(opsional)</small><textarea value={borang.petunjuk_pemantik} onChange={(e) => ubahKolom("petunjuk_pemantik", e.target.value)} /></label>
          <label>Petunjuk pengerjaan <small>(opsional)</small><textarea value={borang.petunjuk_pengerjaan} onChange={(e) => ubahKolom("petunjuk_pengerjaan", e.target.value)} /></label>
          <div className="materi-aksi">
            <button className="btn red" disabled={sibuk}>{sibuk ? "Menyimpan..." : "Simpan"}</button>
            <button type="button" className="btn ghost" onClick={() => setEditor(null)}>Tutup</button>
          </div>

          {editor.id && (
            <>
              <h2 style={{ marginTop: 10 }}>Gambar materi <small>({gambar.length}/5, jpg/png/webp, maks 2 MB)</small></h2>
              <div className="gambar-admin">
                {gambar.map((g) => (
                  <figure key={g.id_gambar}>
                    <img src={urlBackend(g.url)} alt={`Gambar ${g.urutan}`} />
                    <button type="button" className="btn bahaya" onClick={() => void hapusGambar(g.id_gambar)}>Hapus</button>
                  </figure>
                ))}
              </div>
              {gambar.length < 5 && (
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={sibuk} onChange={(e) => void unggah(e)} aria-label="Unggah gambar" />
              )}
            </>
          )}
        </form>
      )}

      <div className="judul-baris">
        <h2>Daftar materi</h2>
        <button type="button" className="btn red" onClick={bukaTambah}>+ Tambah Materi</button>
      </div>
      {!daftar && !galat && <p className="sub">Memuat...</p>}
      {daftar?.length === 0 && <div className="card"><p>Belum ada materi. Klik &quot;Tambah Materi&quot; untuk membuat yang pertama.</p></div>}
      {daftar?.map((m) => (
        <div key={m.id_materi} className="card materi-kartu">
          <div>
            <b>{m.judul}</b>
            <p>{ALGORITMA.find(([k]) => k === m.algoritma)?.[1] ?? m.algoritma} · urutan {m.urutan} · {m.gambar.length} gambar{m.pertanyaan_pemantik ? " · ada pemantik" : ""}</p>
          </div>
          <div className="materi-aksi">
            <button type="button" className="btn" onClick={() => void bukaUbah(m.id_materi)}>Ubah</button>
            <button type="button" className="btn bahaya" onClick={() => void hapus(m)}>Hapus</button>
          </div>
        </div>
      ))}
    </div>
  );
}
