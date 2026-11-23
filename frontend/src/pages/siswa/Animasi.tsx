import { useEffect, useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import { useDataSiswa } from "../../components/dataSiswa";
import KerangkaMateri from "../../components/KerangkaMateri";
import Pemantik from "../../components/Pemantik";
import TampilanMerge from "../../components/TampilanMerge";
import { useMateriIni } from "../../components/useMateriIni";
import { pesanGalat, simulasi, tandaiTahap } from "../../services/api";
import type { SimulasiResp } from "../../types/api";
import { ambilLangkahMerge } from "../../types/animasiMerge";
import "./Animasi.css";

const DATA_AWAL = "5, 1, 3, 12, 10, 30";

/** "5, 1 3" -> [5, 1, 3]; mengembalikan pesan galat kalau tidak sah (aturan sama dengan backend). */
function urai(teks: string): { data: number[] } | { galat: string } {
  const bagian = teks.split(/[,\s]+/).filter(Boolean);
  const data = bagian.map(Number);
  if (data.some((n) => !Number.isInteger(n))) return { galat: "Isi hanya bilangan bulat, dipisah koma." };
  if (data.length < 2 || data.length > 12) return { galat: "Masukkan 2 sampai 12 angka." };
  if (data.some((n) => n < -999 || n > 999)) return { galat: "Angka harus antara -999 dan 999." };
  return { data };
}

export default function Animasi() {
  const materi = useMateriIni();
  const { muatUlang } = useDataSiswa();
  const navigate = useNavigate();
  const [teks, setTeks] = useState(DATA_AWAL);
  const [sim, setSim] = useState<SimulasiResp | null>(null);
  const [langkah, setLangkah] = useState(0); // 0 = data awal, k = setelah langkah ke-k
  const [main, setMain] = useState(false);
  const [kecepatan, setKecepatan] = useState(50); // 0..100
  const [galat, setGalat] = useState("");
  const [memuat, setMemuat] = useState(false);

  const algoritma = materi?.algoritma;
  const sudahDibaca = materi?.progres.materi_dibaca ?? false;
  const sudahDibuka = materi?.progres.animasi_dibuka ?? false;
  const idMateri = materi?.id_materi;
  const total = sim?.jumlah_langkah ?? 0;
  const jeda = 1600 - kecepatan * 14; // ms per langkah

  /** Ambil langkah-langkah animasi dari backend. */
  async function muatAnimasi(masukan: string) {
    if (!algoritma) return;
    const hasil = urai(masukan);
    if ("galat" in hasil) return setGalat(hasil.galat);
    setMemuat(true);
    setGalat("");
    setMain(false);
    try {
      setSim(await simulasi(algoritma, { data: hasil.data, arah: "naik" }));
      setLangkah(0);
    } catch (e) {
      setSim(null);
      setGalat(pesanGalat(e));
    } finally {
      setMemuat(false);
    }
  }

  // Muat animasi awal ketika halaman (atau materinya) berganti.
  useEffect(() => {
    if (!algoritma) return;
    let batal = false;
    simulasi(algoritma, { data: [5, 1, 3, 12, 10, 30], arah: "naik" })
      .then((r) => { if (!batal) { setSim(r); setLangkah(0); setGalat(""); } })
      .catch((e: unknown) => { if (!batal) { setSim(null); setGalat(pesanGalat(e)); } });
    return () => { batal = true; };
  }, [algoritma]);

  // Menandai tahap Animasi "dibuka" sekali, begitu halaman ini terbuka.
  useEffect(() => {
    if (idMateri === undefined || !sudahDibaca || sudahDibuka) return;
    tandaiTahap(idMateri, "animasi").then(() => muatUlang()).catch(() => { /* tombol Lanjut tetap terkunci */ });
  }, [idMateri, sudahDibaca, sudahDibuka, muatUlang]);

  // Putar otomatis.
  useEffect(() => {
    if (!main) return;
    const t = setInterval(() => setLangkah((s) => Math.min(s + 1, total)), jeda);
    return () => clearInterval(t);
  }, [main, jeda, total]);
  useEffect(() => {
    if (main && langkah >= total) setMain(false);
  }, [main, langkah, total]);

  // Lacak "siapa" kotak mana setelah tiap langkah, supaya bisa digeser mulus.
  const urutanId = useMemo(() => {
    if (!sim) return [] as number[][];
    let id = sim.data_awal.map((_, k) => k);
    let prev = sim.data_awal;
    const hasil = [id];
    for (const l of sim.langkah) {
      const cur = l.susunan_sesudah;
      const baru = [...id];
      const beda = cur.map((v, k) => (v !== prev[k] ? k : -1)).filter((k) => k >= 0);
      if (beda.length === 2 && prev[beda[0]] === cur[beda[1]] && prev[beda[1]] === cur[beda[0]]) {
        [baru[beda[0]], baru[beda[1]]] = [baru[beda[1]], baru[beda[0]]];
      }
      hasil.push(baru);
      id = baru;
      prev = cur;
    }
    return hasil;
  }, [sim]);

  if (!materi) return <Navigate to="/" replace />;
  if (!materi.progres.terbuka.animasi) return <Navigate to={`/materi/${materi.id_materi}`} replace />;

  const aktif = sim && langkah > 0 ? sim.langkah[langkah - 1] : null;
  const susunan = sim ? (aktif ? aktif.susunan_sesudah : sim.data_awal) : [];
  const n = susunan.length;
  const ukuran = n <= 5 ? 52 : n <= 7 ? 44 : n <= 9 ? 38 : 30;
  const jarak = 8;
  const SLOT = ukuran + jarak;
  const sorot = aktif?.baris_kode ?? [];
  const sebelum = sim && langkah > 1 ? sim.langkah[langkah - 2].susunan_sesudah : sim?.data_awal ?? [];
  const tukar = !!aktif && aktif.susunan_sesudah.some((v, k) => v !== sebelum[k]);
  const idSekarang = urutanId[langkah] ?? susunan.map((_, k) => k);
  const akhir = total > 0 && langkah === total;
  // Merge sort punya bentuk langkah sendiri (bagi, gabung, bandingkan, tulis, ...).
  const adalahMerge = algoritma === "merge_sort";
  const langkahMerge = adalahMerge ? ambilLangkahMerge(aktif) : null;

  function terapkan(e: FormEvent) {
    e.preventDefault();
    void muatAnimasi(teks);
  }
  function putar() {
    if (langkah >= total) setLangkah(0);
    setMain((v) => !v);
  }

  return (
    <KerangkaMateri
      materi={materi}
      sekarang="animasi"
      kembali={`/materi/${materi.id_materi}`}
      lanjut={<button type="button" className="btn pink" disabled={!materi.progres.animasi_dibuka}
        onClick={() => navigate(`/materi/${materi.id_materi}/kuis`)}>Lanjut</button>}
    >
      <Pemantik pertanyaan={materi.pertanyaan_pemantik} petunjuk={materi.petunjuk_pemantik} />
      <div className="card kodec isi-anim">
        <div className="anim" style={{ "--u": `${ukuran}px`, "--j": `${jarak}px` } as CSSProperties}>
          <form className="row" onSubmit={terapkan}>
            <input className="inp" value={teks} onChange={(e) => setTeks(e.target.value)} aria-label="Data yang diurutkan" />
            <button className="btn" disabled={memuat}>{memuat ? "..." : "Terapkan"}</button>
          </form>
          {galat && <p className="galat" role="alert">{galat}</p>}

          {adalahMerge ? (
            <TampilanMerge susunan={susunan} langkah={langkahMerge} nomor={langkah} />
          ) : (
            <>
              <div className="label-j">
                {susunan.map((_, k) => (
                  <span key={k}>{aktif && !akhir ? (k === aktif.i ? "j" : k === aktif.j ? "j+1" : "") : ""}</span>
                ))}
              </div>

              <div className="geser" style={{ width: n * SLOT - jarak }}>
                {idSekarang.map((_, id) => {
                  const pos = idSekarang.indexOf(id);
                  const dibandingkan = !!aktif && (pos === aktif.i || pos === aktif.j);
                  const kelas = akhir
                    ? "akhir"
                    : dibandingkan
                      ? (tukar ? `tukar ${pos === aktif!.i ? "atas" : "bawah"}` : "banding")
                      : "awal";
                  return (
                    <span key={id} className="slot-geser"
                      style={{ transform: `translateX(${pos * SLOT}px)`, transitionDuration: `${Math.min(0.5, jeda / 1000 * 0.6)}s` }}>
                      <b key={`${langkah}-${kelas}`} className={kelas}>{susunan[pos]}</b>
                    </span>
                  );
                })}
              </div>

              <div className="indeks">
                {susunan.map((_, k) => <span key={k}>{k}</span>)}
              </div>
            </>
          )}

          <div className="expl">
            {aktif
              ? aktif.penjelasan
              : sim
                ? `Array awal berisi ${sim.data_awal.length} elemen, play untuk memulai.`
                : "Memuat animasi..."}
          </div>

          <div className="ctl">
            <button type="button" aria-label="Ulang dari awal" onClick={() => { setMain(false); setLangkah(0); }}><RotateCcw size={16} /></button>
            <button type="button" aria-label="Langkah sebelumnya" disabled={langkah === 0} onClick={() => { setMain(false); setLangkah((s) => Math.max(0, s - 1)); }}><SkipBack size={16} /></button>
            <button type="button" className="go" aria-label={main ? "Jeda" : "Putar"} disabled={!sim} onClick={putar}>{main ? <Pause size={16} /> : <Play size={16} />}</button>
            <button type="button" aria-label="Langkah berikutnya" disabled={langkah >= total} onClick={() => { setMain(false); setLangkah((s) => Math.min(total, s + 1)); }}><SkipForward size={16} /></button>
            <input type="range" min={0} max={total} value={langkah} aria-label="Posisi langkah" onChange={(e) => { setMain(false); setLangkah(Number(e.target.value)); }} />
            <small>{langkah} / {total}</small>
          </div>
          <label className="kec">Kecepatan <input type="range" min={0} max={100} value={kecepatan} onChange={(e) => setKecepatan(Number(e.target.value))} /></label>

          <div className="legenda">
            <span><i className="banding" />dibandingkan</span>
            {adalahMerge
              ? <span><i className="am-ditulis" />ditulis</span>
              : <span><i className="tukar" />ditukar</span>}
            {adalahMerge && <span><i className="am-terurut" />bagian terurut</span>}
            <span><i className="akhir" />posisi akhir</span>
          </div>
        </div>
        <div>
          <h2>Kode C</h2>
          <pre className="blok-kode">
            {sim ? sim.kode_c.map((baris, i) => (
              <div key={i} className={sorot.includes(i + 1) ? "baris sorot" : "baris"}><span className="no">{i + 1}</span>{baris}</div>
            )) : null}
          </pre>
        </div>
      </div>
    </KerangkaMateri>
  );
}
