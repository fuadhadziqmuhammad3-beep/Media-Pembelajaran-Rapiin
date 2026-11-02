import { Navigate, Route, Routes } from "react-router-dom";
import Masuk from "./pages/publik/Masuk";

export default function App() {
  return (
    <Routes>
      <Route path="/masuk" element={<Masuk />} />
      <Route path="*" element={<Navigate to="/masuk" replace />} />
    </Routes>
  );
}