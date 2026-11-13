import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import './sign-in.css';

const SignInApp: React.FC = () => {
    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            // Hantar data ke endpoint backend Gin
            const response = await fetch('http://localhost:8080/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            const result = await response.json();

            if (response.ok) {
                alert('Log masuk berjaya!');
                // Simpan token atau lakukan redirect
                localStorage.setItem('token', result.token);
            } else {
                alert(result.message || 'Log masuk gagal');
            }
        } catch (error) {
            console.error('Ralat semasa log masuk:', error);
            alert('Gagal menyambung ke pelayan backend');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container">
            {/* Panel Kiri */}
            <div className="left-panel">
                <div className="left-content">
                    <h1>Belajar sorting dengan website interaktif.</h1>
                    <p>Empat algoritma, animasi langkah demi langkah, kuis kode C, dan soal deret lepas</p>
                </div>
                <div className="footer-text">
                    Web Interaktif  2026   ©
                </div>
            </div>

            {/* Panel Kanan */}
            <div className="right-panel">
                <div className="card">
                    <div className="toggle-buttons">
                        <button type="button" className="toggle-btn active">Masuk</button>
                        <button
                            type="button"
                            className="toggle-btn"
                            onClick={() => { window.location.hash = '#daftar'; }}
                        >
                            Daftar
                        </button>
                    </div>

                    <h2 className="card-title">Masuk ke Akunmu</h2>
                    <p className="card-subtitle">Progres belajarmu tersimpan di akun ini</p>

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label htmlFor="email">Email</label>
                            <input
                                id="email"
                                type="email"
                                className="form-control"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="password">Kata Sandi</label>
                            <input
                                id="password"
                                type="password"
                                className="form-control"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>

                        <button type="submit" className="btn-submit" disabled={loading}>
                            {loading ? 'Memproses...' : 'Masuk'}
                        </button>

                        <a href="#lupa-password" className="forgot-link">
                            Lupa kata sandi?
                        </a>
                    </form>
                </div>
            </div>
        </div>
    );
};

// Mount komponen ke DOM
const rootElement = document.getElementById('root');
if (rootElement) {
    const root = ReactDOM.createRoot(rootElement);
    root.render(<SignInApp />);
}