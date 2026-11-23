import { useState } from "react";
import { hapusForm, hapusSoal, pesanGalat, tambahForm, ubahForm } from "../../services/api";
import type { FormDetail, RingkasanMateriEvaluasi, SoalAdmin, TipeSoal } from "../../types/api";
import EditorSoal from "./EditorSoal";

interface Props {
  judul: string;
  tipe: TipeSoal;
  form: FormDetail | null;
  /** Dipakai untuk membuat form baru (tab materi). */
  idMateri?: number;
  /** Diisi hanya untuk form Evaluasi Akhir (tidak bisa dibuat/dihapus, soal memilih materi). */
  evaluasi?: RingkasanMateriEvaluasi[];
  muatUlang: () => Promise<void>;
}

function Ringkas({ soal, tipe }: { soal: SoalAdmin; tipe: TipeSoal }) {
  if (tipe === "fill_blank") {
    return (
      <>
        {soal.kode_soal && <pre className="blok-kode ringkas">{soal.kode_soal}</pre>}
        <span className="meta">
          {(soal.kunci ?? []).map((k) => `Kotak ${k.nomor_kosong}: ${k.jawaban.join(" / ")}`).join("  ·  ")}
        </span>
      </>
    );
  }
  return <span className="meta">Data awal: {(soal.data_awal ?? []).join(", ")} · urut {soal.arah_urutan ?? "naik"}</span>;
}

export default function BagianForm({ judul, tipe, form, idMateri, evaluasi, muatUlang }: Props) {
  const [editor, setEditor] = useState<{ soal: SoalAdmin | null } | null>(null);
  const [tampil, setTampil] = useState(String(form?.jumlah_tampil ?? (tipe === "fill_blank" ? 5 : 2)));
  const [galat, setGalat] = useState("");
  const [info, setInfo] = useState("");

  async function jalankan(kerja: () => Promise<string>) {
    setGalat("");
    setInfo("");
    try {
      setInfo(await kerja());
      await muatUlang();
    } catch (e) {
      setGalat(pesanGalat(e));
    }
  }

  function angkaTampil(): number | null {
    const n = Number(tampil);
    if (!Number.isInteger(n) || n < 1 || n > 50) {
      setGalat("Jumlah tampil harus bilangan bulat 1 sampai 50.");
      return null;
    }
    return n;
  }

  const ringkasanMateri = new Map((evaluasi ?? []).map((m) => [m.id_materi, m.judul]));

  return (
    <section className="adm-hal" style={{ gap: 12 }}>
      <h2>{judul}</h2>
      {galat && <p className="galat" role="alert">{galat}</p>}
      {info && <p className="ok-pesan">{info}</p>}

      {!form && (
        <div className="card form-kepala">
          <span>Belum ada form {tipe === "fill_blank" ? "kuis" : "Soal Spesial"} untuk materi ini. Soal tampil per sesi:</span>
          <input type="number" min={1} max={50} value={tampil} onChange={(e) => setTampil(e.target.value)} aria-label="Jumlah soal tampil" />
          <button type="button" className="btn red" onClick={() => {
            const n = angkaTampil();
            if (n !== null && idMateri !== undefined) void jalankan(async () => { await tambahForm(idMateri, tipe, n); return "Form dibuat."; });
          }}>Buat form</button>
        </div>
      )}

      {form && (
        <>
          <div className="card form-kepala">
            <span><b>{form.jumlah_soal}</b> soal di bank · tampil per sesi:</span>
            <input type="number" min={1} max={50} value={tampil} onChange={(e) => setTampil(e.target.value)} aria-label="Jumlah soal tampil" />
            <button type="button" className="btn" onClick={() => {
              const n = angkaTampil();
              if (n !== null) void jalankan(async () => { await ubahForm(form.id_form, n); return "Jumlah tampil disimpan."; });
            }}>Simpan</button>
            <button type="button" className="btn red" onClick={() => { setEditor({ soal: null }); setInfo(""); setGalat(""); }}>+ Tambah Soal</button>
            {!evaluasi && (
              <button type="button" className="btn bahaya" onClick={() => {
                if (window.confirm("Hapus seluruh form beserta semua soalnya? Tidak bisa dibatalkan.")) {
                  void jalankan(async () => { await hapusForm(form.id_form); return "Form dihapus."; });
                }
              }}>Hapus form</button>
            )}
          </div>

          {evaluasi && (
            <div className="ringkasan-eval">
              {evaluasi.map((m) => (
                <span key={m.id_materi} className={`chip ${m.cukup ? "" : "blok"}`}>{m.judul}: {m.jumlah_soal} soal{m.cukup ? "" : ` (kurang ${m.kurang})`}</span>
              ))}
            </div>
          )}

          {editor && (
            <EditorSoal
              key={editor.soal?.id_soal ?? "baru"}
              tipe={tipe}
              idForm={form.id_form}
              soal={editor.soal}
              evaluasi={evaluasi}
              onBatal={() => setEditor(null)}
              onSelesai={(pesan) => { setEditor(null); void jalankan(async () => pesan); }}
            />
          )}

          {form.soal.length === 0 && <div className="card"><p>Belum ada soal. Klik &quot;+ Tambah Soal&quot;.</p></div>}
          {form.soal.map((s) => (
            <div key={s.id_soal} className="card materi-kartu">
              <div className="soal-baris" style={{ flex: 1, minWidth: 240 }}>
                <div><span className="nomor">#{s.nomor_urut}</span>{s.pertanyaan}</div>
                {evaluasi && <span className="meta">Materi: {ringkasanMateri.get(s.id_materi) ?? s.id_materi}</span>}
                <Ringkas soal={s} tipe={tipe} />
              </div>
              <div className="materi-aksi">
                <button type="button" className="btn" onClick={() => { setEditor({ soal: s }); setInfo(""); setGalat(""); }}>Ubah</button>
                <button type="button" className="btn bahaya" onClick={() => {
                  if (window.confirm("Hapus soal ini? Soal yang sudah pernah dijawab siswa tidak bisa dihapus.")) {
                    void jalankan(async () => { await hapusSoal(s.id_soal); return "Soal dihapus."; });
                  }
                }}>Hapus</button>
              </div>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
