import { useState } from 'react';
import { api } from '../api/api';
import { LOGIN_HERO_IMAGE } from '../utils/images';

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
      localStorage.setItem(
        'skillmart_user',
        JSON.stringify({
          _id: data._id,
          name: data.name,
          email: data.email,
          role: data.role,
          isPremium: data.isPremium,
          premiumPlan: data.premiumPlan,
        })
      );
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
          <div className="fv-logo fv-logo--white" onClick={onBackToCatalog}>
            <span>skillmart</span>
            <span className="fv-logo-dot">.</span>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}
            onClick={onBackToCatalog}
          >
            Kembali ke beranda
          </button>
        </div>

        <div className="auth-hero-content" style={{ maxWidth: 460, marginTop: 'auto' }}>
          <h1 style={{ fontSize: '2.45rem', fontWeight: 600, lineHeight: 1.2, marginBottom: 20, letterSpacing: '-0.02em' }}>
            Mulai sukses lebih cepat bersama SkillMart
          </h1>
          <ul style={{ listStyle: 'none', display: 'grid', gap: 12, fontSize: '0.98rem', color: 'rgba(255,255,255,0.92)' }}>
            <li>✓ Ribuan pilihan keahlian lokal di berbagai kategori</li>
            <li>✓ Pembayaran aman melalui Escrow resmi SkillMart</li>
            <li>✓ Pantau status pesanan dari awal hingga selesai</li>
          </ul>
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-box">
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--fv-text-strong)', marginBottom: 6, letterSpacing: '-0.02em' }}>
            {isRegister ? 'Buat akun baru' : 'Masuk ke akun Anda'}
          </h2>
          <p className="muted" style={{ marginBottom: 24 }}>
            {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError('');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--fv-accent-bright)',
                fontWeight: 700,
                textDecoration: 'underline',
                cursor: 'pointer',
              }}
            >
              {isRegister ? 'Masuk di sini' : 'Gabung di sini'}
            </button>
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {isRegister && (
              <>
                <div className="form-group">
                  <label className="form-label">Nama lengkap</label>
                  <input
                    className="input"
                    required
                    placeholder="Contoh: Agus Firman"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Peran akun</label>
                  <select
                    className="input"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                  >
                    <option value="pelanggan">Pelanggan (Pencari jasa)</option>
                    <option value="penyedia">Penyedia jasa (Freelancer)</option>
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
                placeholder="Minimal 6 karakter"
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
                  <label className="form-label">Bio &amp; keahlian singkat</label>
                  <input
                    className="input"
                    placeholder="Contoh: Analis Pasar Modal & Web Developer"
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: 12, marginTop: 8, fontSize: '0.96rem' }}
              disabled={loading}
            >
              {loading ? 'Memproses...' : isRegister ? 'Daftar akun' : 'Masuk'}
            </button>
          </form>

          <p className="muted" style={{ fontSize: '0.78rem', marginTop: 22, lineHeight: 1.5 }}>
            Dengan melanjutkan, Anda menyetujui ketentuan penggunaan dan sistem Escrow resmi SkillMart.
          </p>
        </div>
      </div>
    </div>
  );
}
