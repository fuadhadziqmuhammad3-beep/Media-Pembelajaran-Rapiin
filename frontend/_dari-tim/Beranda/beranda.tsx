import React, { useState, ChangeEvent } from 'react';
// @ts-expect-error import css tanpa type declaration
import './beranda.css';

type FilterType = 'semua' | 'berjalan' | 'selesai';
type DotColor = 'pink' | 'dark-pink' | 'green';

interface MateriCardData {
  id: string;
  title: string;
  status: 'berjalan' | 'selesai';
  dots: DotColor[];
}

const materiList: MateriCardData[] = [
  {
    id: '1',
    title: 'Bubble Sort',
    status: 'selesai',
    dots: ['pink', 'pink', 'dark-pink', 'green'],
  },
  {
    id: '2',
    title: 'Selection Sort',
    status: 'selesai',
    dots: ['green', 'green', 'dark-pink', 'dark-pink'],
  },
  {
    id: '3',
    title: 'Merge Sort',
    status: 'selesai',
    dots: ['green', 'pink', 'dark-pink', 'green'],
  },
  {
    id: '4',
    title: 'Quick Sort',
    status: 'selesai',
    dots: ['pink', 'dark-pink', 'pink', 'pink'],
  },
];

export const Beranda: React.FC = () => {
  const [filter, setFilter] = useState<FilterType>('semua');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredMateri = materiList.filter((item) => {
    const matchesFilter = filter === 'semua' || item.status === filter;
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  return (
    <div className="beranda-container">
      {/* Outer Mini Sidebar */}
      <aside className="mini-sidebar">
        <div className="logo">Logo</div>
        <nav className="mini-nav">
          <a href="#" className="mini-item active" aria-label="Beranda">
            <span className="icon">🏠</span>
          </a>
          <a href="#" className="mini-item" aria-label="Progres">
            <span className="icon">📊</span>
          </a>
          <a href="#" className="mini-item" aria-label="Prestasi">
            <span className="icon">🏆</span>
          </a>
          <a href="#" className="mini-item" aria-label="Materi">
            <span className="icon">📖</span>
          </a>
        </nav>
        <div className="mini-footer">
          <a href="#" className="mini-item" aria-label="Keluar">
            <span className="icon">🚪</span>
          </a>
        </div>
      </aside>

      {/* Main Sidebar Navigation */}
      <aside className="main-sidebar">
        <div className="user-profile">
          <div className="avatar"></div>
          <span className="user-name">nama</span>
        </div>

        <div className="sidebar-section">
          <p className="section-title">Menu</p>
          <ul className="nav-list">
            <li className="active"><a href="#">Beranda</a></li>
            <li><a href="#">Evaluasi</a></li>
            <li><a href="#">Pembahasan</a></li>
          </ul>
        </div>

        <div className="sidebar-section">
          <p className="section-title">Materi</p>
          <ul className="nav-list">
            <li><a href="#">Bubble Sort</a></li>
            <li><a href="#">Selection Sort</a></li>
            <li><a href="#">Merge Sort</a></li>
            <li><a href="#">Quick Sort</a></li>
          </ul>
        </div>

        <div className="sidebar-section sub-materi-tree">
          {materiList.map((item) => (
            <div key={item.id} className="tree-group">
              <div className="tree-header">📂 {item.title}</div>
              <ul className="tree-children">
                <li>⏱ Kuis</li>
                <li>➕ Soal Spesial</li>
              </ul>
            </div>
          ))}
          <div className="tree-group">
            <div className="tree-header">⭐ Evaluasi Akhir</div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <header className="welcome-header">
          <h1 className="welcome-title">Selamat datang, (nama user)</h1>
          <p className="welcome-subtitle">Mari mempelajari algoritma pengurutan data secara interaktif.</p>
        </header>

        {/* Banner Grid */}
        <section className="banner-grid">
          <div className="banner-card progress-card">
            <p className="card-label">Progres Belajar</p>
            <div className="progress-value">100%</div>
            <div className="badge-pill">16 dari 16 tahap selesai</div>
            <a href="#" className="link-action">Lihat pembahasan &rarr;</a>
          </div>

          <div className="banner-card animation-card">
            <h3>Animasi</h3>
          </div>
        </section>

        {/* Section List Materi */}
        <section className="materi-section">
          <div className="materi-header">
            <h2>Materi</h2>
            <div className="materi-controls">
              <div className="filter-tabs">
                {(['semua', 'berjalan', 'selesai'] as FilterType[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={`filter-btn ${filter === tab ? 'active' : ''}`}
                    onClick={() => setFilter(tab)}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>
              <div className="search-box">
                <span className="search-icon">🔍</span>
                <input
                  type="text"
                  placeholder="Cari Algoritma"
                  value={searchQuery}
                  onChange={handleSearchChange}
                />
              </div>
            </div>
          </div>

          <div className="materi-grid">
            {filteredMateri.map((materi) => (
              <div key={materi.id} className="materi-card">
                <div className="card-indicators">
                  {materi.dots.map((color, idx) => (
                    <span key={`${materi.id}-dot-${idx}`} className={`dot ${color}`}></span>
                  ))}
                </div>
                <h3>{materi.title}</h3>
                <div className="progress-bar-group">
                  <span className="bar full"></span>
                  <span className="bar full"></span>
                  <span className="bar full"></span>
                  <span className="bar full"></span>
                </div>
                <p className="card-footer-info">4 dari 4 materi selesai</p>
              </div>
            ))}
          </div>
        </section>

        {/* Banner Evaluasi Akhir */}
        <section className="evaluasi-card">
          <div className="evaluasi-info">
            <h3>Evaluasi akhir</h3>
            <p>Semua materi selesai. Saatnya menguji pemahamanmu.</p>
          </div>
          <button type="button" className="btn-evaluasi">Mulai Evaluasi</button>
        </section>
      </main>
    </div>
  );
};

export default Beranda;