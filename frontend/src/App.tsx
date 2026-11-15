import { Navigate, Route, Routes } from "react-router-dom";
import HalamanSementara from "./components/HalamanSementara";
import LayoutSiswa from "./components/LayoutSiswa";
import RuteLindung from "./components/RuteLindung";
import Daftar from "./pages/publik/Daftar";
import LupaPassword from "./pages/publik/LupaPassword";
import Masuk from "./pages/publik/Masuk";
import ResetPassword from "./pages/publik/ResetPassword";
import Animasi from "./pages/siswa/Animasi";
import Beranda from "./pages/siswa/Beranda";
import Evaluasi from "./pages/siswa/Evaluasi";
import Kuis from "./pages/siswa/Kuis";
import KuisHasil from "./pages/siswa/KuisHasil";
import Materi from "./pages/siswa/Materi";
import Pembahasan from "./pages/siswa/Pembahasan";
import SoalSpesial from "./pages/siswa/SoalSpesial";

export default function App() {
  return (
    <Routes>
      {/* Publik */}
      <Route path="/masuk" element={<Masuk />} />
      <Route path="/daftar" element={<Daftar />} />
      <Route path="/lupa-password" element={<LupaPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Siswa */}
      <Route element={<RuteLindung peran="user" />}>
        <Route element={<LayoutSiswa />}>
          <Route path="/" element={<Beranda />} />
          <Route path="/materi/:id" element={<Materi />} />
          <Route path="/materi/:id/animasi" element={<Animasi />} />
          <Route path="/materi/:id/kuis" element={<Kuis />} />
          <Route path="/materi/:id/kuis/hasil" element={<KuisHasil />} />
          {/* Sementara, diganti di langkah berikutnya */}
          <Route path="/materi/:id/spesial" element={<SoalSpesial />} />
          <Route path="/evaluasi" element={<Evaluasi />} />
          <Route path="/pembahasan" element={<Pembahasan />} />
        </Route>
      </Route>

      {/* Admin (sementara, diganti di langkah berikutnya) */}
      <Route element={<RuteLindung peran="admin" />}>
        <Route path="/admin" element={<HalamanSementara judul="Dashboard admin" />} />
      </Route>

      <Route path="*" element={<Navigate to="/masuk" replace />} />
    </Routes>
  );
}
