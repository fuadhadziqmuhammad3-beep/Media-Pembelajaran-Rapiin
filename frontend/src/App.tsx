import { useEffect, useState, type ReactElement } from "react"; // TAMBAHAN
import { Navigate, Route, Routes } from "react-router-dom";
import Masuk from "./pages/publik/Masuk";
import Daftar from "./pages/publik/Daftar";
// TAMBAHAN: halaman publik
import LupaSandi from "./pages/publik/LupaSandi";
import SandiBaru from "./pages/publik/SandiBaru";
// TAMBAHAN: halaman siswa
import Beranda from "./pages/siswa/Beranda";
import Materi from "./pages/siswa/Materi";
import Animasi from "./pages/siswa/Animasi";
import Kuis from "./pages/siswa/Kuis";
import KuisSelesai from "./pages/siswa/KuisSelesai";
import SoalSpesial from "./pages/siswa/SoalSpesial";
import SoalSpesialMerge from "./pages/siswa/SoalSpesialMerge";
import Pembahasan from "./pages/siswa/Pembahasan";
// TAMBAHAN: halaman admin
import AdminDashboard from "./pages/admin/Dashboard";
import AdminPengguna from "./pages/admin/Pengguna";
import AdminPenggunaDetail from "./pages/admin/PenggunaDetail";
import AdminMateri from "./pages/admin/Materi";
import AdminBankSoal from "./pages/admin/BankSoal";
import AdminTambahSoal from "./pages/admin/TambahSoal";
// TAMBAHAN: sesuaikan path ini dengan lokasi api.ts di proyekmu
import { ambilToken, dataAkun } from "./lib/api";

// TAMBAHAN: penjaga halaman. Tanpa token / token tidak sah -> kembali ke /masuk.
// Dengan admin: hanya akun ber-role "admin" yang boleh masuk.
function Lindungi({ admin, children }: { admin?: boolean; children: ReactElement }) {
  const [status, setStatus] = useState<"cek" | "ok" | "tolak">("cek");
  useEffect(() => {
    if (!ambilToken()) { setStatus("tolak"); return; }
    dataAkun()
      .then((akun) => {
        const peran = (akun as unknown as { role?: string }).role; // sesuaikan nama field di MeResp
        setStatus(admin && peran !== "admin" ? "tolak" : "ok");
      })
      .catch(() => setStatus("tolak"));
  }, [admin]);
  if (status === "cek") return null;
  return status === "ok" ? children : <Navigate to="/masuk" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/masuk" element={<Masuk />} />
      <Route path="/daftar" element={<Daftar />} />

      {/* TAMBAHAN: publik */}
      <Route path="/lupa-sandi" element={<LupaSandi />} />
      <Route path="/sandi-baru/:token" element={<SandiBaru />} />

      {/* TAMBAHAN: siswa */}
      <Route path="/beranda" element={<Lindungi><Beranda /></Lindungi>} />
      <Route path="/materi" element={<Lindungi><Materi /></Lindungi>} />
      <Route path="/animasi" element={<Lindungi><Animasi /></Lindungi>} />
      <Route path="/kuis" element={<Lindungi><Kuis /></Lindungi>} />
      <Route path="/kuis-selesai" element={<Lindungi><KuisSelesai /></Lindungi>} />
      <Route path="/soal-spesial" element={<Lindungi><SoalSpesial /></Lindungi>} />
      <Route path="/soal-spesial-merge" element={<Lindungi><SoalSpesialMerge /></Lindungi>} />
      <Route path="/pembahasan" element={<Lindungi><Pembahasan /></Lindungi>} />

      {/* TAMBAHAN: admin */}
      <Route path="/admin" element={<Lindungi admin><AdminDashboard /></Lindungi>} />
      <Route path="/admin/pengguna" element={<Lindungi admin><AdminPengguna /></Lindungi>} />
      <Route path="/admin/pengguna/:id" element={<Lindungi admin><AdminPenggunaDetail /></Lindungi>} />
      <Route path="/admin/materi" element={<Lindungi admin><AdminMateri /></Lindungi>} />
      <Route path="/admin/bank-soal/:tab?" element={<Lindungi admin><AdminBankSoal /></Lindungi>} />
      <Route path="/admin/tambah-soal/:tab?" element={<Lindungi admin><AdminTambahSoal /></Lindungi>} />

      <Route path="*" element={<Navigate to="/masuk" replace />} />
    </Routes>
  );
}