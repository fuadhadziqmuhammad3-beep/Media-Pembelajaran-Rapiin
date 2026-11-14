import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { Peran } from "../types/api";

/** Pembungkus rute: hanya `peran` yang cocok yang boleh melihat isinya. */
export default function RuteLindung({ peran }: { peran: Peran }) {
  const { sesi, memuat } = useAuth();

  if (memuat) return <p style={{ padding: 24 }}>Memuat...</p>;
  if (!sesi) return <Navigate to="/masuk" replace />;
  if (sesi.role !== peran) return <Navigate to={sesi.role === "admin" ? "/admin" : "/"} replace />;
  return <Outlet />;
}
