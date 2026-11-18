import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { pesanGalat, tambahSoal, ubahSoal } from "../../services/api";
import "../../components/KodeIsian.css";
import type { RingkasanMateriEvaluasi, SoalAdmin, SoalInput, TipeSoal } from "../../types/api";

interface Props {
  tipe: TipeSoal;
  idForm: number;
  soal: SoalAdmin | null;
  /** Hanya untuk form Evaluasi: pilihan materi tempat soal ini berasal. */
  evaluasi?: RingkasanMateriEvaluasi[];
  onSelesai: (pesan: string) => void;
  onBatal: () => void;
}

/** Nomor kotak kosong unik dari kode soal, berurutan. Kotak kosong ditulis {{1}}, {{2}}, dst. */
function kotakKosong(kode: string): number[] {
  const nomor = new Set<number>();
  for (const m of kode.matchAll(/\{\{(\d+)\}\}/g)) nomor.add(Number(m[1]));
  return [...nomor].sort((a, b) => a - b);
}

export default function EditorSoal({ tipe, idForm, soal, evaluasi, onSelesai, onBatal }: Props) {
  const [pertanyaan, setPertanyaan] = useState(soal?.pertanyaan ?? "");
  const [pembahasan, setPembahasan] = useState(soal?.pembahasan ?? "");
  const [batas, setBatas] = useState(String(soal?.batas_salah ?? 3));
  const [kode, setKode] = useState(soal?.kode_soal ?? "");
  const [kunci, setKunci] = useState<Record<number, string>>(() => {
    const awal: Record<number, string> = {};
    for (const k of soal?.kunci ?? []) awal[k.nomor_kosong] = k.jawaban.join("\n");
    return awal;
  });
  const [data, setData] = useState((soal?.data_awal ?? []).join(", "));
  const [arah, setArah] = useState(soal?.arah_urutan ?? "naik");
  const [idMateri, setIdMateri] = useState<string>(soal ? String(soal.id_materi) : String(evaluasi?.[0]?.id_materi ?? ""));
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const kotak = kotakKosong(kode);
  const areaKode = useRef<HTMLTextAreaElement>(null);

  /** Menyisipkan {{n}} berikutnya di posisi kursor (atau di akhir kode bila kursor belum ada). */
  function sisipkanIsian() {
    const teks = `{{${(kotak[kotak.length - 1] ?? 0) + 1}}}`;
    const el = areaKode.current;
    const awal = el?.selectionStart ?? kode.length;
    const akhir = el?.selectionEnd ?? kode.length;
    setKode(kode.slice(0, awal) + teks + kode.slice(akhir));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(awal + teks.length, awal + teks.length);
    });
  }

  async function simpan(e: FormEvent) {
    e.preventDefault();
    setGalat("");
    const batasSalah = Number(batas);
    if (!Number.isInteger(batasSalah) || batasSalah < 1 || batasSalah > 10) {
      setGalat("Batas salah harus bilangan bulat 1 sampai 10.");
      return;
    }
    const input: SoalInput = {
      pertanyaan: pertanyaan.trim(),
      pembahasan: pembahasan.trim() === "" ? null : pembahasan.trim(),
      batas_salah: batasSalah,
    };
    if (evaluasi) input.id_materi = Number(idMateri);

    if (tipe === "fill_blank") {
      input.kode_soal = kode.replace(/\r/g, "").trimEnd();
      input.kunci = kotak.map((n) => ({
        nomor_kosong: n,
        jawaban: (kunci[n] ?? "").split("\n").map((x) => x.trim()).filter((x) => x !== ""),
      }));
    } else {
      const angka = data.split(/[\s,;]+/).filter((x) => x !== "").map(Number);
      if (angka.some((n) => !Number.isInteger(n))) {
        setGalat("Data awal hanya boleh berisi bilangan bulat, dipisah koma.");
        return;
      }
      input.data_awal = angka;
      input.arah_urutan = arah;
    }

    setSibuk(true);
    try {
      if (soal) await ubahSoal(soal.id_soal, input);
      else await tambahSoal(idForm, input);
      onSelesai(soal ? "Soal diperbarui." : "Soal ditambahkan.");
    } catch (err) {
      setGalat(pesanGalat(err));
    } finally {
      setSibuk(false);
    }
  }

  return (
    <form className="card borang" onSubmit={(e) => void simpan(e)}>
      <h2>{soal ? "Ubah soal" : "Tambah soal"}</h2>
      {evaluasi && (
        <label>Materi asal soal
          <select value={idMateri} onChange={(e) => setIdMateri(e.target.value)}>
            {evaluasi.map((m) => <option key={m.id_materi} value={m.id_materi}>{m.judul}</option>)}
          </select>
        </label>
      )}
      <label>Pertanyaan atau perintah<textarea value={pertanyaan} onChange={(e) => setPertanyaan(e.target.value)} /></label>

      {tipe === "fill_blank" ? (
        <>
          <label>Kode C dengan bagian kosong
            <textarea ref={areaKode} className="kode" spellCheck={false} value={kode} onChange={(e) => setKode(e.target.value)} />
          </label>
          <div><button type="button" className="btn" onClick={sisipkanIsian}>Sisipkan isian berikutnya</button></div>
          <p className="petunjuk-kecil">Tulis <code>{"{{1}}"}</code>, <code>{"{{2}}"}</code>, dan seterusnya di tempat kotak kosong. Nomornya harus berurutan mulai dari 1, maksimal 20 kotak. Huruf besar/kecil dan spasi diabaikan saat dicocokkan.</p>
          {kotak.length === 0 && <p className="petunjuk-kecil">Belum ada kotak kosong terdeteksi.</p>}
          {kotak.map((n) => (
            <div key={n} className="kunci-blok">
              <b>Kotak {n}</b>
              <textarea placeholder="Satu jawaban benar per baris (boleh lebih dari satu)" value={kunci[n] ?? ""}
                onChange={(e) => setKunci((k) => ({ ...k, [n]: e.target.value }))} />
            </div>
          ))}
        </>
      ) : (
        <>
          <label>Data awal <small>(4 sampai 8 bilangan bulat unik, dipisah koma, belum terurut)</small>
            <input value={data} onChange={(e) => setData(e.target.value)} placeholder="5, 1, 4, 2, 8" />
          </label>
          <label>Arah urutan
            <select value={arah} onChange={(e) => setArah(e.target.value)}>
              <option value="naik">Naik (kecil ke besar)</option>
              <option value="turun">Turun (besar ke kecil)</option>
            </select>
          </label>
        </>
      )}

      <label>Pembahasan <small>(opsional, ditampilkan ke siswa setelah menjawab)</small><textarea value={pembahasan} onChange={(e) => setPembahasan(e.target.value)} /></label>
      <label>Batas salah <small>(1 sampai 10)</small><input type="number" min={1} max={10} value={batas} onChange={(e) => setBatas(e.target.value)} style={{ maxWidth: 100 }} /></label>

      <div className="pratinjau">
        <b>Pratinjau</b>
        {pertanyaan.trim() === "" && kode.trim() === "" && data.trim() === "" ? (
          <p className="petunjuk-kecil">Pratinjau muncul setelah kamu mengisi soal.</p>
        ) : (
          <>
            {pertanyaan.trim() !== "" && <p>{pertanyaan}</p>}
            {tipe === "fill_blank" && kode.trim() !== "" && (
              <pre className="kode-isian">{kode.split(/(\{\{\d+\}\})/).map((bagian, i) => {
                const m = /^\{\{(\d+)\}\}$/.exec(bagian);
                return m ? <span key={i} className="kosong">{`kotak ${m[1]}`}</span> : bagian;
              })}</pre>
            )}
            {tipe === "drag_drop" && data.trim() !== "" && <p className="petunjuk-kecil">Data awal: {data} · urut {arah}</p>}
          </>
        )}
      </div>

      {galat && <p className="galat" role="alert">{galat}</p>}
      <div className="materi-aksi">
        <button className="btn red" disabled={sibuk}>{sibuk ? "Menyimpan..." : "Simpan soal"}</button>
        <button type="button" className="btn ghost" onClick={onBatal}>Batal</button>
      </div>
    </form>
  );
}
