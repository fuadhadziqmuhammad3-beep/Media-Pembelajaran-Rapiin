import { ReactNode } from 'react';
import { Home, BarChart3, Trophy, Bookmark, LogOut, User, FolderOpen, FileText, Target, ArrowDownToLine, Expand, Star, Folder, HelpCircle, Move, RotateCcw, SkipBack, SkipForward, Play } from 'lucide-react';
import './base.css';

export const SOAL = 'Sepuluh siswa berbaris acak. Kamu hanya boleh meminta dua siswa yang berdiri bersebelahan untuk bertukar tempat. Bagaimana caramu mengurutkan mereka dari yang terpendek?';
export const ALGO = [['Bubble Sort', BarChart3, 'bubble'], ['Selection Sort', Target, 'selection'], ['Merge Sort', ArrowDownToLine, 'merge'], ['Quick Sort', Expand, 'quick']] as const;

const Rail = ({ admin }: { admin?: boolean }) => (
  <aside className="rail">
    <span className="logo">Logo</span>
    <a className="on" href={admin ? '#admin-dashboard' : '#beranda'}><Home /></a>
    {!admin && <><BarChart3 /><Trophy /></>}
    <Bookmark />
    <a className="out" href="#"><LogOut size={32} /></a>
  </aside>
);

type SP = { aktif?: string; home?: boolean; kunci?: boolean };
const Student = ({ aktif = '', home, kunci }: SP) => (
  <aside className="side">
    <div className="who"><i className={'av' + (home ? '' : ' p')} /><div><div>{home ? 'nama' : 'ratulin'}</div>{!home && <small className="mail">ratulintang18@gmail.com</small>}</div></div>
    <p className="lbl">Menu</p>
    <nav className="nav">
      <a href="#beranda" className={aktif === 'beranda' ? 'on' + (kunci ? ' grey' : '') : ''}><Home size={18} />Beranda</a>
      <a><Trophy size={18} />Evaluasi</a>
      <a href="#pembahasan" className={aktif === 'pembahasan' ? 'on' : ''}><Bookmark size={18} />Pembahasan</a>
    </nav>
    <p className="lbl" style={{ marginTop: 70 }}>Materi</p>
    <nav className="nav">{ALGO.map(([n, I]) => <a key={n} href={n === 'Bubble Sort' ? '#materi' : undefined} className={aktif === 'materi' && n === 'Bubble Sort' ? 'on' : ''}><I size={18} />{n}</a>)}</nav>
    <hr />
    <div className="tree">
      {ALGO.map(([n]) => <div key={n}><div className="t"><Folder size={18} />{n}</div><div className="c"><span><HelpCircle size={12} />Kuis</span><span><Move size={12} />Soal Spesial</span></div></div>)}
      <div className="t"><Star size={18} />Evaluasi Akhir</div>
    </div>
  </aside>
);

const Admin = ({ aktif }: { aktif: string }) => (
  <aside className="side">
    <div className="who adm"><i className="av a">A</i><div>Admin rapiin<small className="mail">Admin@urutin.id</small></div></div>
    <span className="badge">Admin</span>
    <p className="lbl">Menu</p>
    <nav className="nav">
      {([['admin-dashboard', 'Dashboard', Home], ['admin-pengguna', 'Pengguna', User], ['admin-materi', 'Materi', FolderOpen], ['admin-bank-soal', 'Bank Soal', FileText]] as const).map(([h, n, I]) =>
        <a key={h} href={'#' + h} className={aktif === h ? 'on' : ''}><I size={18} />{n}{n === 'Pengguna' && <em>1</em>}</a>)}
    </nav>
    <hr />
    <p className="lbl" style={{ marginTop: 28 }}>Bank soal per materi</p>
    <nav className="nav">
      {ALGO.map(([n, I, k]) => <a key={n} href={'#admin-bank-soal/' + k}><I size={18} />{n}</a>)}
      <a href="#admin-bank-soal/evaluasi"><Star size={18} />Evaluasi Akhir</a>
    </nav>
  </aside>
);

export const StudentShell = ({ children, ...p }: SP & { children: ReactNode }) => (
  <div className="app"><Rail /><Student {...p} /><main className="main">{children}</main></div>
);
export const AdminShell = ({ aktif, children }: { aktif: string; children: ReactNode }) => (
  <div className="app"><Rail admin /><Admin aktif={aktif} /><main className="main">{children}</main></div>
);

const STEP = [['materi', 'Materi'], ['animasi', 'Animasi'], ['kuis', 'Kuis'], ['soal-spesial', 'Soal Spesial']];
export const Lesson = ({ now, title = 'Bubble Sort', prev, next, children }: { now: string; title?: string; prev: string; next: string; children?: ReactNode }) => (
  <StudentShell>
    <small className="crumb">Beranda / Bubble Sort</small>
    <h1>{title}</h1>
    <div className="steps">{STEP.map(([k, n]) => <a key={k} href={'#' + k} className={k === now ? 'on' : ''}><b>✓</b>{n}</a>)}</div>
    {children}
    <div className="foot"><a className="btn ghost" href={prev}>Kembali</a><a className="btn pink" href={next}>Lanjut</a></div>
  </StudentShell>
);

export const Pemantik = () => (
  <div className="card pemantik">
    <h2 style={{ fontSize: 24, marginBottom: 8 }}>Pertanyaan pemantik</h2>
    <p>{SOAL}</p>
    <button className="btn" style={{ marginTop: 14 }}>Lihat Petunjuk</button>
  </div>
);

export const Anim = () => (
  <div className="anim">
    <div className="row"><input className="inp" defaultValue="5, 1, 3, 12, 10, 30" /><button className="btn">Terapkan</button></div>
    <div className="boxes">{[5, 1, 3, 12, 10, 30].map((n, i) => <b key={i} className={i === 0 || i === 5 ? 'red' : 'mint'}>{n}</b>)}</div>
    <div className="expl">Penjelasan &amp; Intruksi</div>
    <div className="ctl"><button><RotateCcw size={16} /></button><button><SkipBack size={16} /></button><button className="go"><Play size={16} /></button><button><SkipForward size={16} /></button><input type="range" /><small>1 / 22</small></div>
    <label className="sub">Kecepatan <input type="range" /></label>
  </div>
);
