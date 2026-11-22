import { Route, Routes } from "react-router-dom";
import LayoutAdmin from "./components/LayoutAdmin";
import LayoutSiswa from "./components/LayoutSiswa";
import RuteLindung from "./components/RuteLindung";
import NotFound from "./pages/NotFound";
import Daftar from "./pages/publik/Daftar";
import LupaPassword from "./pages/publik/LupaPassword";
import Masuk from "./pages/publik/Masuk";
import ResetPassword from "./pages/publik/ResetPassword";
import AdminBankSoal from "./pages/admin/AdminBankSoal";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminMateri from "./pages/admin/AdminMateri";
import AdminPengguna from "./pages/admin/AdminPengguna";
import AdminPenggunaDetail from "./pages/admin/AdminPenggunaDetail";
import Animasi from "./pages/siswa/Animasi";
import Beranda from "./pages/siswa/Beranda";
import Evaluasi from "./pages/siswa/Evaluasi";
import Kuis from "./pages/siswa/Kuis";
import KuisHasil from "./pages/siswa/KuisHasil";
import Materi from "./pages/siswa/Materi";
import Pembahasan from "./pages/siswa/Pembahasan";
import GantiSandiSiswa from "./pages/siswa/GantiSandi";
import GantiSandiAdmin from "./pages/admin/GantiSandi";
import SoalSpesial from "./pages/siswa/SoalSpesial";
import LayoutAuth from "./components/LayoutAuth";

export default function App() {
  return (
    <Routes>
      {/* Publik */}
      <Route element={<LayoutAuth />}>
        <Route path="/masuk" element={<Masuk />} />
        <Route path="/daftar" element={<Daftar />} />
      </Route>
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
          <Route path="/akun" element={<GantiSandiSiswa />} />
        </Route>
      </Route>

      {/* Admin */}
      <Route element={<RuteLindung peran="admin" />}>
        <Route element={<LayoutAdmin />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/pengguna" element={<AdminPengguna />} />
          <Route path="/admin/pengguna/:id" element={<AdminPenggunaDetail />} />
          {/* Sementara, diganti di langkah berikutnya */}
          <Route path="/admin/materi" element={<AdminMateri />} />
          <Route path="/admin/bank-soal" element={<AdminBankSoal />} />
          <Route path="/admin/akun" element={<GantiSandiAdmin />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
