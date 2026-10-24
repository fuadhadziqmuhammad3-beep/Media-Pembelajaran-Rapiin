// Menginisialisasi Icon Lucide
declare const lucide: any;

interface AlgoritmaItem {
  id: string;
  nama: string;
  status: 'berjalan' | 'selesai';
  selesai: number;
  total: number;
}

class DashboardApp {
  private materiItems: AlgoritmaItem[] = [
    { id: '1', nama: 'Bubble Sort', status: 'selesai', selesai: 4, total: 4 },
    { id: '2', nama: 'Bubble Sort', status: 'selesai', selesai: 4, total: 4 },
    { id: '3', nama: 'Bubble Sort', status: 'selesai', selesai: 4, total: 4 },
    { id: '4', nama: 'Bubble Sort', status: 'selesai', selesai: 4, total: 4 }
  ];

  constructor() {
    this.init();
  }

  private init(): void {
    document.addEventListener('DOMContentLoaded', () => {
      // Load Lucide Icons
      if (typeof lucide !== 'undefined') {
        lucide.createIcons();
      }

      this.setupFilterTabs();
      this.setupSearch();
      this.setupInteractions();
    });
  }

  // Mengatur event listener tab filter (Semua, Berjalan, Selesai)
  private setupFilterTabs(): void {
    const tabs = document.querySelectorAll<HTMLButtonElement>('.tab-btn');
    tabs.forEach((tab) => {
      tab.addEventListener('click', (e) => {
        const target = e.currentTarget as HTMLButtonElement;
        tabs.forEach((t) => t.classList.remove('active'));
        target.classList.add('active');

        const filter = target.getAttribute('data-filter');
        this.filterMateri(filter || 'semua');
      });
    });
  }

  // Mengatur fitur pencarian
  private setupSearch(): void {
    const searchInput = document.getElementById('searchInput') as HTMLInputElement;
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const query = (e.target as HTMLInputElement).value.toLowerCase();
        this.searchMateri(query);
      });
    }
  }

  private filterMateri(filterType: string): void {
    console.log(`Filtering materi by: ${filterType}`);
    // Logika tambahan untuk menyaring item kartu berdasarkan status
  }

  private searchMateri(query: string): void {
    const cards = document.querySelectorAll<HTMLElement>('.materi-card');
    cards.forEach((card) => {
      const title = card.querySelector('h3')?.textContent?.toLowerCase() || '';
      if (title.includes(query)) {
        card.style.display = 'flex';
      } else {
        card.style.display = 'none';
      }
    });
  }

  private setupInteractions(): void {
    const btnEvaluasi = document.querySelector<HTMLButtonElement>('.btn-evaluasi');
    if (btnEvaluasi) {
      btnEvaluasi.addEventListener('click', () => {
        alert('Memulai evaluasi akhir!');
      });
    }
  }
}

// Jalankan aplikasi
new DashboardApp();