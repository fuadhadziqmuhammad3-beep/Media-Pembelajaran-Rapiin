import { useEffect, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { useDataSiswa } from "../../components/dataSiswa";
import KerangkaMateri from "../../components/KerangkaMateri";
import { useMateriIni } from "../../components/useMateriIni";
import MaskotKuis from "../../components/MaskotKuis";
import { useMaskotKuis } from "../../components/useMaskotKuis";
import { detailSesi, langkahSpesial, mulaiSpesial, pesanGalat, petunjukSpesial, spesialTerakhir } from "../../services/api";
import type { LangkahInput, Petunjuk, Sesi, SesiRingkas, SoalUser } from "../../types/api";
import "./SoalSpesial.css";

interface Pesan { jenis: "ok" | "salah" | "info"; judul: string; teks: string }

function uraikanPetunjuk(p: Petunjuk): string {
  if (p.aksi === "tukar") return `Tukar kotak ke-${p.i + 1} dan ke-${p.j + 1}.`;
  if (p.aksi === "ambil") return `Ambil elemen terdepan dari bagian ${p.sisi ?? "yang benar"}.`;
  return "Pasangan ini tidak perlu ditukar. Tekan \"Tidak Perlu Ditukar\".";
}

export default function SoalSpesial() {
  const materi = useMateriIni();
  const { muatUlang } = useDataSiswa();
  const [sesi, setSesi] = useState<Sesi | null>(null);
  const [hasil, setHasil] = useState<SesiRingkas | null>(null);
  const [aktif, setAktif] = useState(0);
  const [terpilih, setTerpilih] = useState<number | null>(null);
  const [pesan, setPesan] = useState<Record<number, Pesan>>({});
  const [pesanAkhir, setPesanAkhir] = useState<Pesan | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [putaran, setPutaran] = useState(0); // naik = muat ulang dari server (ulangi)
  const [seret, setSeret] = useState<number | null>(null);
  const [sasaran, setSasaran] = useState<number | null>(null);
  const [seretSisi, setSeretSisi] = useState<"kiri" | "kanan" | null>(null);
  const maskot = useMaskotKuis();

  const id = materi?.id_materi;
  const terbuka = materi?.progres.terbuka.spesial ?? false;

  useEffect(() => {
    if (id === undefined || !terbuka) return;
    let batal = false;
    (async () => {
      try {
        const t = await spesialTerakhir(id);
        let s: Sesi | null = null;
        if (t.berlangsung) {
          s = (await detailSesi(t.berlangsung.id_sesi_kuis)).sesi;
        } else if (t.terakhir_selesai && putaran === 0) {
          if (!batal) setHasil(t.terakhir_selesai);
          return;
        } else {
          s = (await mulaiSpesial(id)).sesi;
        }
        if (!batal && s) {
          setSesi(s);
          setHasil(null);
          const pertama = s.soal.findIndex((q) => q.status === "belum");
          setAktif(pertama < 0 ? 0 : pertama);
          setTerpilih(null);
          setPesan({});
          setPesanAkhir(null);
        }
      } catch (e) {
        if (!batal) setGalat(pesanGalat(e));
      }
    })();
    return () => { batal = true; };
  }, [id, terbuka, putaran]);

  if (!materi) return <Navigate to="/" replace />;
  if (!terbuka) return <Navigate to={`/materi/${materi.id_materi}/kuis`} replace />;

  const dasar = `/materi/${materi.id_materi}`;
  const soal: SoalUser | undefined = sesi?.soal[aktif];
  const sp = soal?.spesial;
  const selesai = !!soal && soal.status !== "belum";
  const merge = !!sp && sp.algoritma === "merge_sort";

  function ubahSoal(idSoal: number, fn: (q: SoalUser) => SoalUser) {
    setSesi((s) => s && { ...s, soal: s.soal.map((q) => (q.id_soal === idSoal ? fn(q) : q)) });
  }

  async function kirim(q: SoalUser, input: LangkahInput) {
    if (!sesi || sibuk) return;
    setSibuk(true);
    setGalat("");
    try {
      const { hasil: h } = await langkahSpesial(sesi.id_sesi_kuis, q.id_soal, input);
      ubahSoal(q.id_soal, (x) => ({
        ...x,
        status: h.status,
        jumlah_salah: h.jumlah_salah,
        sisa_kesempatan: h.sisa_kesempatan,
        spesial: x.spesial && {
          ...x.spesial,
          susunan_sekarang: h.susunan_sekarang,
          pasangan_sekarang: h.pasangan_sekarang,
          merge: h.merge,
          langkah_diterima: x.spesial.langkah_diterima + (h.diterima ? 1 : 0),
          poin_sekarang: h.status === "benar" ? h.point_didapat : x.spesial.poin_sekarang,
        },
      }));
      let judul = h.diterima ? "Benar!" : "Belum tepat.";
      if (h.status === "benar") maskot.tampilkan("benar");
      else if (h.status === "gagal") maskot.tampilkan("gagal");
      const p: Pesan = { jenis: h.diterima ? "ok" : "salah", judul, teks: h.penjelasan.replace(/^Belum tepat\.\s*/, "") };
      setPesan((m) => ({ ...m, [q.id_soal]: p }));
      if (h.status === "benar") maskot.tampilkan("benar");
      else if (!h.diterima) maskot.tampilkan("salah");
      if (h.sesi_selesai) {
        await muatUlang();
        const t = await spesialTerakhir(materi!.id_materi);
        setPesanAkhir(p);
        setHasil(t.terakhir_selesai);
      } else if (h.status !== "belum") {
        const berikut = sesi.soal.findIndex((x) => x.id_soal !== q.id_soal && x.status === "belum");
        if (berikut >= 0) setAktif(berikut);
      }
    } catch (e) {
      setGalat(pesanGalat(e));
    } finally {
      setSibuk(false);
      setTerpilih(null);
    }
  }

  async function mintaPetunjuk(q: SoalUser) {
    if (!sesi || sibuk) return;
    setSibuk(true);
    setGalat("");
    try {
      const { petunjuk } = await petunjukSpesial(sesi.id_sesi_kuis, q.id_soal);
      ubahSoal(q.id_soal, (x) => ({
        ...x,
        spesial: x.spesial && { ...x.spesial, jumlah_petunjuk: petunjuk.jumlah_petunjuk, poin_sekarang: petunjuk.poin_sekarang },
      }));
      setPesan((m) => ({ ...m, [q.id_soal]: { jenis: "info", judul: "Petunjuk", teks: `${uraikanPetunjuk(petunjuk)} ${petunjuk.penjelasan}` } }));
    } catch (e) {
      setGalat(pesanGalat(e));
    } finally {
      setSibuk(false);
    }
  }

  function klikKotak(q: SoalUser, indeks: number) {
    if (selesai || sibuk) return;
    if (terpilih === null) setTerpilih(indeks);
    else if (terpilih === indeks) setTerpilih(null);
    else void kirim(q, { aksi: "tukar", i: terpilih, j: indeks });
  }
  const U = { "--u": "54px" } as CSSProperties;
  const tekan = (fn: () => void) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); }
  };
  const lanjut = materi.progres.spesial_selesai
    ? <Link className="btn pink" to={`/pembahasan?materi=${materi.id_materi}`}>Lanjut</Link>
    : <button type="button" className="btn pink" disabled title="Selesaikan semua Soal Spesial dulu">Lanjut</button>;

  return (
    <KerangkaMateri materi={materi} sekarang="spesial" kembali={`${dasar}/kuis/hasil`} lanjut={lanjut}>
      <div className="sp-hal">
        {galat && <p className="galat" role="alert">{galat}</p>}
        {!sesi && !hasil && !galat && <p className="sub">Memuat soal...</p>}

        {hasil && (
          <div className="card hasil-sp">
            <h2>Soal Spesial Selesai</h2>
            <div className="skor"><b>{hasil.total_point}</b><span>poin &nbsp;·&nbsp; {hasil.jumlah_benar} dari {hasil.jumlah_soal} soal selesai</span></div>
            {pesanAkhir && <div className={`msg ${pesanAkhir.jenis}`}><b>{pesanAkhir.judul}</b><span>{pesanAkhir.teks}</span></div>}
            <div className="aksi">
              <Link className="btn red" to={`/pembahasan?materi=${materi.id_materi}`}>Lihat pembahasan</Link>
              <button type="button" className="btn" onClick={() => { setSesi(null); setHasil(null); setPutaran((n) => n + 1); }}>Ulangi Soal Spesial</button>
              <Link className="btn ghost" to="/">Ke Beranda</Link>
            </div>
          </div>
        )}

        {sesi && !hasil && soal && sp && (
          <>
            <div className="card petunjuk">
              <h2>Petunjuk pengerjaan</h2>
              <p>{soal.pertanyaan}</p>
              {merge ? (
                <p>Cara mengerjakan: klik atau seret elemen terdepan (berbingkai merah) dari bagian Kiri atau Kanan ke kotak Hasil gabungan, sampai semua elemen masuk.</p>
              ) : (
                <p>Cara mengerjakan: klik dua kotak, atau seret satu kotak ke kotak lain untuk menukarnya. Tekan &quot;Tidak Perlu Ditukar&quot; kalau pasangan berwarna merah sudah benar.</p>
              )}
              <p>Poin awal 100, setiap petunjuk memotong 5 poin. Kesempatan salah: {soal.jumlah_salah + soal.sisa_kesempatan} kali per soal.</p>
            </div>

            {sesi.soal.length > 1 && (
              <div className="pilih">
                {sesi.soal.map((q, k) => (
                  <button key={q.id_soal} type="button" className={`${k === aktif ? "on" : ""} ${q.status !== "belum" ? q.status : ""}`}
                    onClick={() => { setAktif(k); setTerpilih(null); }}>Soal {q.nomor}</button>
                ))}
              </div>
            )}

            <div className="card kodec isi-spesial">
              <div className="panel" style={U}>
                <div className="info">
                  <span>Langkah {sp.langkah_diterima} / {sp.total_langkah}</span>
                  <span>Poin: {sp.poin_sekarang}</span>
                  <span>Petunjuk dipakai: {sp.jumlah_petunjuk}</span>
                  {!selesai && <span>Sisa kesempatan: {soal.sisa_kesempatan}</span>}
                </div>

                {merge && sp.merge ? (
                  <>
                    <div className="baris"><small>Susunan sekarang</small>
                      <div className="tiles">{sp.susunan_sekarang.map((n, i) => <div key={i} className="kt statis">{n}</div>)}</div>
                    </div>
                    <small>Penggabungan {sp.merge.penggabungan} dari {sp.merge.total_penggabungan}</small>
                    {([
                      ["Bagian Kiri (L)", sp.merge.kiri, sp.pasangan_sekarang?.i, "kiri"],
                      ["Bagian Kanan (R)", sp.merge.kanan, sp.pasangan_sekarang?.j, "kanan"],
                    ] as const).map(([label, isi, depan, sisi]) => (
                      <div className="baris" key={sisi}>
                        <small>{label}</small>
                        <div className="tiles">
                          {isi.map((n, i) => {
                            const bisa = !selesai && !sibuk && i === depan;
                            const ambil = () => { if (bisa) void kirim(soal, { aksi: "ambil", sisi }); };
                            return (
                              <div key={i} role="button" tabIndex={bisa ? 0 : -1} aria-disabled={!bisa}
                                className={`kt ${i === depan ? "banding" : ""} ${depan !== undefined && i < depan ? "habis" : ""} ${seretSisi === sisi && bisa ? "diseret" : ""}`}
                                draggable={bisa}
                                onClick={ambil} onKeyDown={tekan(ambil)}
                                onDragStart={(e) => { setSeretSisi(sisi); e.dataTransfer.setData("text/plain", sisi); }}
                                onDragEnd={() => setSeretSisi(null)}>{n}</div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                    <div className="baris"><small>Hasil gabungan</small>
                      <div className={`slot ${seretSisi ? "siap" : ""}`}
                        onDragOver={(e) => { if (seretSisi) e.preventDefault(); }}
                        onDrop={(e) => { e.preventDefault(); if (seretSisi) void kirim(soal, { aksi: "ambil", sisi: seretSisi }); setSeretSisi(null); }}>
                        {Array.from({ length: sp.merge.kiri.length + sp.merge.kanan.length }, (_, i) => (
                          <i key={i} className={i < sp.merge!.hasil.length ? "isi" : ""}>{sp.merge!.hasil[i] ?? ""}</i>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="tiles">
                    {sp.susunan_sekarang.map((n, i) => {
                      const p = sp.pasangan_sekarang;
                      const aktifKotak = !selesai && !sibuk;
                      return (
                        <div key={i} role="button" tabIndex={aktifKotak ? 0 : -1} aria-disabled={!aktifKotak}
                          className={`kt ${p && (i === p.i || i === p.j) ? "banding" : ""} ${terpilih === i ? "dipilih" : ""} ${seret === i ? "diseret" : ""} ${sasaran === i && seret !== i ? "target" : ""}`}
                          draggable={aktifKotak}
                          onClick={() => klikKotak(soal, i)}
                          onKeyDown={tekan(() => klikKotak(soal, i))}
                          onDragStart={(e) => { setSeret(i); setTerpilih(null); e.dataTransfer.setData("text/plain", String(i)); }}
                          onDragOver={(e) => { if (seret !== null) { e.preventDefault(); setSasaran(i); } }}
                          onDragLeave={() => setSasaran(null)}
                          onDrop={(e) => {
                            e.preventDefault();
                            const dari = seret;
                            setSeret(null); setSasaran(null);
                            if (dari !== null && dari !== i) void kirim(soal, { aksi: "tukar", i: dari, j: i });
                          }}
                          onDragEnd={() => { setSeret(null); setSasaran(null); }}>{n}</div>
                      );
                    })}
                  </div>
                )}

                {pesan[soal.id_soal] && (
                  <div className={`msg ${pesan[soal.id_soal].jenis === "salah" ? "" : pesan[soal.id_soal].jenis}`} role="status">
                    <b>{pesan[soal.id_soal].judul}</b><span>{pesan[soal.id_soal].teks}</span>
                  </div>
                )}
                {selesai && !pesan[soal.id_soal] && (
                  <div className="msg"><b>{soal.status === "benar" ? "Soal ini sudah selesai." : "Kesempatan habis."}</b></div>
                )}

                <div className="aksi2">
                  {!merge && (
                    <button type="button" className="btn" disabled={selesai || sibuk} onClick={() => void kirim(soal, { aksi: "lewati" })}>Tidak Perlu Ditukar</button>
                  )}
                  <button type="button" className="btn" disabled={selesai || sibuk} onClick={() => void mintaPetunjuk(soal)}>Petunjuk (−5 poin)</button>
                </div>
              </div>

              <div>
                <h2>Kode C</h2>
                <pre className="blok-kode">
                  {sp.kode_c.map((baris, i) => (
                    <div key={i} className="baris"><span className="no">{i + 1}</span>{baris}</div>
                  ))}
                </pre>
              </div>
            </div>
          </>
        )}
        <MaskotKuis status={maskot.status} pemicu={maskot.pemicu} />
      </div>
    </KerangkaMateri>
  );
}
