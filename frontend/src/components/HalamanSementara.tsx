import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/** Pengganti sementara sampai halaman aslinya dibuat. Hapus di langkah berikutnya. */
export default function HalamanSementara({ judul }: { judul: string }) {
  const { sesi, keluar } = useAuth();
  const navigate = useNavigate();
  return (
    <div style={{ padding: 24 }}>
      <h1>{judul}</h1>
      <p>Masuk sebagai: {sesi?.akun.nama} ({sesi?.role})</p>
      <button type="button" onClick={() => { keluar(); navigate("/masuk"); }}>Keluar</button>
    </div>
  );
}
