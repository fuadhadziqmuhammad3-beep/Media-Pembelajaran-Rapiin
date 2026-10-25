interface MaterialItem {
  id: string;
  title: string;
  read: string;
  animation: string;
  quiz: string;
  animQuiz: string;
}

const materialsData: MaterialItem[] = [
  { id: 'bubble', title: 'Bubble Sort', read: '1/1', animation: '1/1', quiz: '1/1', animQuiz: '1/1' },
  { id: 'selection', title: 'Selection Sort', read: '1/1', animation: '1/1', quiz: '1/1', animQuiz: '1/1' },
  { id: 'merge', title: 'Merge Sort', read: '1/1', animation: '1/1', quiz: '1/1', animQuiz: '1/1' },
  { id: 'quick', title: 'Quick Sort', read: '1/1', animation: '1/1', quiz: '1/1', animQuiz: '1/1' }
];

function renderMaterials(): void {
  const container = document.getElementById('materials-container');
  if (!container) return;

  container.innerHTML = materialsData.map(item => `
    <div class="material-card">
      <h3 class="material-card-title">${item.title}</h3>
      
      <div class="progress-row">
        <span>Materi dibaca</span>
        <div style="display:flex; align-items:center; gap:8px;">
          <div class="progress-bar-container"><div class="progress-bar-fill fill-pink" style="width: 100%;"></div></div>
          <span class="progress-text">${item.read}</span>
        </div>
      </div>

      <div class="progress-row">
        <span>Animasi dibuka</span>
        <div style="display:flex; align-items:center; gap:8px;">
          <div class="progress-bar-container"><div class="progress-bar-fill fill-pink" style="width: 100%;"></div></div>
          <span class="progress-text">${item.animation}</span>
        </div>
      </div>

      <div class="progress-row">
        <span>Kuis Selesai</span>
        <div style="display:flex; align-items:center; gap:8px;">
          <div class="progress-bar-container"><div class="progress-bar-fill fill-pink" style="width: 100%;"></div></div>
          <span class="progress-text">${item.quiz}</span>
        </div>
      </div>

      <div class="progress-row">
        <span>Soal Animasi</span>
        <div style="display:flex; align-items:center; gap:8px;">
          <div class="progress-bar-container"><div class="progress-bar-fill fill-mint" style="width: 100%;"></div></div>
          <span class="progress-text">${item.animQuiz}</span>
        </div>
      </div>
    </div>
  `).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  renderMaterials();
});