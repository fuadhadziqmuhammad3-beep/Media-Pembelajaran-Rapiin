import { Navigate, Route, Routes } from "react-router-dom";
import Masuk from "./pages/publik/Masuk";
import Daftar from "./pages/publik/Daftar";

export default function App() {
  return (
    <Routes>
      <Route path="/masuk" element={<Masuk />} />
      <Route path="/daftar" element={<Daftar />} />
      <Route path="*" element={<Navigate to="/masuk" replace />} />
    </Routes>
  );
}