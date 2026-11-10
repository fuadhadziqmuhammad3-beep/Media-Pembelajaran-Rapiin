"use strict";
// DATA DUMMY (belum ada pengguna). Nanti diganti data dari backend.
const dashboardData = {
    ringkasan: {
        total_siswa: 0,
        rata_rata_progres: 0,
        selesai_semua_materi: 0,
        rata_rata_skor_evaluasi: null,
    },
    progres_per_materi: [
        { id_materi: 1, judul: "Bubble Sort", materi_dibaca: 0, animasi_dibuka: 0, kuis_selesai: 0, spesial_selesai: 0, total_siswa: 0 },
        { id_materi: 2, judul: "Selection Sort", materi_dibaca: 0, animasi_dibuka: 0, kuis_selesai: 0, spesial_selesai: 0, total_siswa: 0 },
        { id_materi: 3, judul: "Merge Sort", materi_dibaca: 0, animasi_dibuka: 0, kuis_selesai: 0, spesial_selesai: 0, total_siswa: 0 },
        { id_materi: 4, judul: "Quick Sort", materi_dibaca: 0, animasi_dibuka: 0, kuis_selesai: 0, spesial_selesai: 0, total_siswa: 0 },
    ],
    aktivitas_terbaru: [],
};
function setText(id, value) {
    const el = document.getElementById(id);
    if (el)
        el.textContent = String(value);
}
function escapeHtml(teks) {
    return teks
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}
function statusProgres(nilai, total) {
    if (total === 0 || nilai === 0)
        return "kosong";
    if (nilai >= total)
        return "tuntas";
    return "sebagian";
}
function barisProgres(label, nilai, total) {
    const persen = total > 0 ? Math.round((nilai * 100) / total) : 0;
    const status = statusProgres(nilai, total);
    return `
    <div class="progress-row">
      <span>${label}</span>
      <div class="progress-right">
        <div class="progress-bar-container status-${status}">
          <div class="progress-bar-fill fill-${status}" style="width: ${persen}%;"></div>
        </div>
        <span class="progress-text text-${status}">${nilai}/${total}</span>
      </div>
    </div>`;
}
function renderRingkasan(r) {
    setText("stat-total-siswa", r.total_siswa);
    setText("nav-pengguna-badge", r.total_siswa);
    setText("stat-rata-progres", r.rata_rata_progres);
    setText("stat-selesai", r.selesai_semua_materi);
    setText("stat-selesai-total", r.total_siswa);
    setText("stat-rata-skor", r.rata_rata_skor_evaluasi ?? "-");
}
function renderMaterials(list) {
    const container = document.getElementById("materials-container");
    if (!container)
        return;
    container.innerHTML = list.map((m) => `
    <div class="material-card">
      <h3 class="material-card-title">${escapeHtml(m.judul)}</h3>
      ${barisProgres("Materi dibaca", m.materi_dibaca, m.total_siswa)}
      ${barisProgres("Animasi dibuka", m.animasi_dibuka, m.total_siswa)}
      ${barisProgres("Kuis selesai", m.kuis_selesai, m.total_siswa)}
      ${barisProgres("Soal animasi", m.spesial_selesai, m.total_siswa)}
    </div>
  `).join("");
}
function renderAktivitas(list) {
    const container = document.getElementById("activity-container");
    if (!container)
        return;
    if (list.length === 0) {
        container.innerHTML = `<p class="empty-text">Belum ada aktivitas</p>`;
        return;
    }
    container.innerHTML = list.map((a) => `
    <div class="activity-row">
      <span class="activity-name">${escapeHtml(a.nama)}</span>
      <div class="progress-right">
        <span class="progress-text">${a.persen}%</span>
        <div class="progress-bar-container status-${a.persen >= 100 ? "tuntas" : a.persen > 0 ? "sebagian" : "kosong"}">
          <div class="progress-bar-fill fill-${a.persen >= 100 ? "tuntas" : a.persen > 0 ? "sebagian" : "kosong"}" style="width: ${a.persen}%;"></div>
        </div>
      </div>
    </div>
  `).join("");
}
document.addEventListener("DOMContentLoaded", () => {
    renderRingkasan(dashboardData.ringkasan);
    renderMaterials(dashboardData.progres_per_materi);
    renderAktivitas(dashboardData.aktivitas_terbaru);
});
