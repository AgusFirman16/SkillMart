import { useState } from 'react';
import { api } from '../api/api';
import { LOGIN_HERO_IMAGE, getAvatarUrl } from '../utils/images';

export default function LoginPage({ onSuccess, onBackToCatalog }) {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'pelanggan',
    bio: '',
    contact: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = isRegister
        ? await api.register(form)
        : await api.login({ email: form.email, password: form.password });

      localStorage.setItem('skillmart_token', data.token);
      localStorage.setItem('skillmart_user', JSON.stringify({
        _id: data._id,
        name: data.name,
        email: data.email,
        role: data.role,
      }));
      onSuccess(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-hero-photo" style={{ backgroundImage: `url(${LOGIN_HERO_IMAGE})` }}>
        <div className="auth-hero-overlay" />

        <div className="auth-hero-content" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="brand-icon" style={{ background: '#fff', color: '#7a1c24' }}>✦</div>
            <span style={{ fontSize: '1.35rem', fontWeight: 800 }}>SkillMart</span>
          </div>
          <button
            className="btn btn-sm"
            style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', backdropFilter: 'blur(4px)' }}
            onClick={onBackToCatalog}
          >
            ← Lihat Katalog
          </button>
        </div>

        <div className="auth-hero-content" style={{ maxWidth: 500, marginTop: 'auto' }}>
          <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', marginBottom: 14 }}>
            📍 MARKETPLACE KEAHLIAN LOKAL
          </span>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, lineHeight: 1.18, marginBottom: 14 }}>
            Temukan keahlian terbaik, lebih dekat dari yang kamu kira.
          </h1>
          <p style={{ fontSize: '1rem', opacity: 0.9, marginBottom: 22 }}>
            Dari analisa pasar modal, pembuatan website, desain poster, hingga servis laptop—temukan penyedia jasa lokal tepercaya untuk setiap kebutuhanmu.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex' }}>
              {['Agus F', 'Paber B', 'Abi T'].map((n, i) => (
                <img
                  key={n}
                  src={getAvatarUrl(n)}
                  alt={n}
                  style={{ width: 32, height: 32, borderRadius: '50%', border: '2px solid #fff', marginLeft: i > 0 ? -10 : 0 }}
                />
              ))}
            </div>
            <span style={{ fontSize: '0.86rem', opacity: 0.95 }}>
              Dipercaya <strong>2.500+ pengguna</strong> di komunitas lokal
            </span>
          </div>
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-box">
          <h2 style={{ fontSize: '1.85rem', fontWeight: 800, marginBottom: 6 }}>
            {isRegister ? 'Buat Akun SkillMart' : 'Selamat datang kembali'}
          </h2>
          <p className="muted" style={{ marginBottom: 22 }}>
            {isRegister
              ? 'Daftar sebagai Pelanggan atau Penyedia Jasa profesional.'
              : 'Masuk untuk melanjutkan pesanan dan menemukan jasa terbaik.'}
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {isRegister && (
              <>
                <div className="form-group">
                  <label className="form-label">Nama Lengkap</label>
                  <input
                    className="input"
                    required
                    placeholder="Contoh: Agus Firman"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Peran Akun</label>
                  <select
                    className="input"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                  >
                    <option value="pelanggan">Pelanggan (Pencari Jasa)</option>
                    <option value="penyedia">Penyedia Jasa (Freelancer)</option>
                  </select>
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="input"
                required
                placeholder="nama@email.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Kata sandi</label>
              <input
                type="password"
                className="input"
                required
                minLength={6}
                placeholder="Masukkan kata sandi"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            {isRegister && (
              <>
                <div className="form-group">
                  <label className="form-label">Nomor WhatsApp / Kontak</label>
                  <input
                    className="input"
                    placeholder="0812xxxxxxxx"
                    value={form.contact}
                    onChange={(e) => setForm({ ...form, contact: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Bio &amp; Keahlian Singkat</label>
                  <input
                    className="input"
                    placeholder="Contoh: Analis Pasar Modal & Web Developer"
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  />
                </div>
              </>
            )}

            <button className="btn btn-primary" style={{ width: '100%', padding: 12, marginTop: 6 }} disabled={loading}>
              {loading ? 'Memproses...' : isRegister ? '→ Daftar Sekarang' : '→ Masuk'}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 20, fontSize: '0.9rem' }}>
            {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
            <button
              type="button"
              onClick={() => { setIsRegister(!isRegister); setError(''); }}
              style={{ background: 'none', border: 'none', color: '#7a1c24', fontWeight: 700, cursor: 'pointer' }}
            >
              {isRegister ? 'Masuk di sini' : 'Daftar sekarang'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
