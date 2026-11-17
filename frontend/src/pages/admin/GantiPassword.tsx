import FormGantiPassword from "../../components/FormGantiPassword";

export default function GantiPassword() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <h2 style={{ fontSize: 28 }}>Ganti Kata Sandi</h2>
      <p className="sub">Masukkan kata sandi lamamu, lalu pilih kata sandi baru.</p>
      <FormGantiPassword minimal={8} />
    </div>
  );
}
