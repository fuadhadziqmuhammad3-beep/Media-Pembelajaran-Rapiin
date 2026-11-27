import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import "./IsiMarkdown.css";

interface Props {
  teks: string;
}

/** Menampilkan isi materi. Mendukung Markdown (judul, daftar, tabel, tebal, kode).
 *  Teks biasa tetap terbaca: satu baris baru dipertahankan sebagai pindah baris. */
export default function IsiMarkdown({ teks }: Props) {
  return (
    <div className="teks markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={{
          table: ({ children }) => (
            <div className="tabel-gulir">
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {teks}
      </ReactMarkdown>
    </div>
  );
}
