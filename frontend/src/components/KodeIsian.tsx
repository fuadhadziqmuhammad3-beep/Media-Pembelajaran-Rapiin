import "./KodeIsian.css";

interface Props {
  /** Kode C dengan kotak kosong bertanda {{1}}, {{2}}, ... */
  kode: string;
  nilai: string[];
  terkunci: boolean;
  onUbah: (indeks: number, nilai: string) => void;
}

/** Menampilkan kode C; setiap {{n}} menjadi kolom isian. */
export default function KodeIsian({ kode, nilai, terkunci, onUbah }: Props) {
  const bagian = kode.split(/(\{\{\d+\}\})/);
  return (
    <pre className="kode-isian blok-kode">
      {bagian.map((b, i) => {
        const cocok = /^\{\{(\d+)\}\}$/.exec(b);
        if (!cocok) return <span key={i}>{b}</span>;
        const n = Number(cocok[1]) - 1;
        const isi = nilai[n] ?? "";
        return (
          <input
            key={i}
            className="kosong"
            value={isi}
            disabled={terkunci}
            size={Math.max(6, isi.length + 1)}
            aria-label={`Kotak kosong ${n + 1}`}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => onUbah(n, e.target.value)}
          />
        );
      })}
    </pre>
  );
}
