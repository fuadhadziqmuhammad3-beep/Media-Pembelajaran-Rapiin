import { Outlet, useLocation } from "react-router-dom";
import KerangkaAuth from "./KerangkaAuth";

/** Kerangka tetap untuk /masuk dan /daftar, supaya kartu dan pill tab tidak dibuat ulang saat pindah. */
export default function LayoutAuth() {
  const { pathname } = useLocation();
  const tab = pathname === "/daftar" ? "daftar" : "masuk";
  return (
    <KerangkaAuth tab={tab} kampus kelas={tab}>
      <Outlet />
    </KerangkaAuth>
  );
}