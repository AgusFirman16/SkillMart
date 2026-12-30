import { useEffect, useState } from 'react';
import { api } from '../api/api';
import { getAvatarUrl, LOGIN_HERO_IMAGE } from '../utils/images';
import PaymentInfoBox from '../components/PaymentInfoBox';

export default function ProfilePage({ onLogout, onUserUpdated }) {
  const [profile, setProfile] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState('Bulanan');
  const [paymentMethod, setPaymentMethod] = useState('QRIS SkillMart');
  const [loadingUpgrade, setLoadingUpgrade] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const loadProfile = () => {
    api.getProfile()
      .then((data) => {
        setProfile(data);
        if (onUserUpdated) onUserUpdated(data);
      })
      .catch((err) => setMsg({ type: 'error', text: err.message }));
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleUpgrade = async () => {
    setLoadingUpgrade(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await api.upgradePremium(selectedPlan, paymentMethod);
      setProfile(res.user);
      const saved = JSON.parse(localStorage.getItem('skillmart_user') || '{}');
      const updatedLocal = { ...saved, isPremium: true, premiumPlan: res.user.premiumPlan };
      localStorage.setItem('skillmart_user', JSON.stringify(updatedLocal));
      if (onUserUpdated) onUserUpdated(updatedLocal);
      setMsg({ type: 'success', text: res.message });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoadingUpgrade(false);
    }
  };

  const planAmount = selectedPlan === 'Tahunan' ? 399000 : 49000;
  const isProvider = profile?.role === 'penyedia';
  const isAdmin = profile?.role === 'admin';
  const roleLabel = isAdmin ? 'Administrator' : isProvider ? 'Penyedia Jasa' : 'Pelanggan';

  return (
    <div className="container" style={{ maxWidth: 900 }}>
      {msg.text && (
        <div className={`alert ${msg.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {msg.text}
        </div>
      )}

      {!profile ? (
        <p className="muted">Memuat profil...</p>
      ) : (
        <div style={{ display: 'grid', gap: 24 }}>
          {/* Account Header Card */}
          <div className="card">
            <div
              style={{
                height: 140,
                backgroundImage: `url(${LOGIN_HERO_IMAGE})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                position: 'relative',
              }}
            >
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(120deg, rgba(15,7,31,0.86), rgba(88,28,135,0.78))' }} />
            </div>

            <div className="card-padded" style={{ marginTop: -44, position: 'relative' }}>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
                  <img
                    src={getAvatarUrl(profile.name)}
                    alt={profile.name}
                    style={{ width: 84, height: 84, borderRadius: '50%', border: '4px solid var(--fv-card)', objectFit: 'cover', objectPosition: 'top center' }}
                  />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <h2 style={{ fontSize: '1.45rem', fontWeight: 700, color: 'var(--fv-text-strong)' }}>{profile.name}</h2>
                      {profile.isPremium && (
                        <span className="badge badge-pro">
                          {isProvider ? 'Seller PRO' : 'Member VIP'} ({profile.premiumPlan})
                        </span>
                      )}
                    </div>
                    <span className={`badge ${isAdmin ? 'badge-pro' : 'badge-maroon'}`} style={{ marginTop: 4 }}>
                      {roleLabel}
                    </span>
                  </div>
                </div>

                <button type="button" className="btn btn-outline btn-sm" onClick={onLogout}>
                  Keluar dari akun
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gap: 10,
                  fontSize: '0.94rem',
                  background: 'var(--fv-surface)',
                  padding: 18,
                  borderRadius: 8,
                  border: '1px solid var(--fv-border)',
                }}
              >
                <div><strong style={{ color: 'var(--fv-text-strong)' }}>Email:</strong> {profile.email}</div>
                <div><strong style={{ color: 'var(--fv-text-strong)' }}>Kontak / WhatsApp:</strong> {profile.contact || '-'}</div>
                <div>
                  <strong style={{ color: 'var(--fv-text-strong)' }}>{isAdmin ? 'Peran / Bio:' : isProvider ? 'Bio & keahlian:' : 'Profil:'}</strong>{' '}
                  {profile.bio || (isAdmin ? 'Administrator Platform SkillMart' : isProvider ? 'Penyedia jasa profesional SkillMart' : 'Pelanggan terdaftar SkillMart')}
                </div>
                <div>
                  <strong style={{ color: 'var(--fv-text-strong)' }}>Status keanggotaan:</strong>{' '}
                  {isAdmin
                    ? 'Akses Penuh Administrator Platform'
                    : profile.isPremium
                    ? `${isProvider ? 'Seller PRO' : 'Member VIP'} (${profile.premiumPlan}) — aktif hingga ${new Date(profile.premiumUntil).toLocaleDateString('id-ID')}`
                    : 'Akun reguler (Gratis)'}
                </div>
              </div>
            </div>
          </div>

          {/* Panel khusus Admin atau Kartu Upgrade PRO/VIP untuk Pelanggan/Penyedia */}
          {isAdmin ? (
            <div className="card card-padded" style={{ borderColor: 'var(--fv-accent)', background: 'var(--fv-card)' }}>
              <span className="badge badge-pro" style={{ marginBottom: 8 }}>
                Akses Administrator Aktif
              </span>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--fv-text-strong)', marginBottom: 6 }}>
                Panel Kontrol Platform SkillMart
              </h3>
              <p className="muted" style={{ lineHeight: 1.6 }}>
                Akun ini memiliki hak akses penuh untuk melihat seluruh pesanan, memantau ringkasan pendapatan komisi transaksi (10%/5%) &amp; langganan PRO/VIP di menu <strong>Semua Pesanan</strong>, serta mengelola kategori dan layanan jasa di menu <strong>Jelajahi Jasa</strong>.
              </p>
            </div>
          ) : (
          <div className="card card-padded" style={{ borderColor: 'var(--fv-accent)', background: 'var(--fv-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <span className="badge badge-pro" style={{ marginBottom: 8 }}>
                  {isProvider ? 'SkillMart Seller PRO' : 'SkillMart Member VIP'}
                </span>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--fv-text-strong)' }}>
                  {isProvider ? 'Tingkatkan visibilitas layanan Anda' : 'Hemat biaya layanan di setiap pesanan'}
                </h3>
                <p className="muted" style={{ marginTop: 4, maxWidth: '60ch' }}>
                  {isProvider
                    ? 'Tampilkan jasa Anda lebih atas di katalog pencarian dengan lencana PRO dan potongan komisi platform 50%.'
                    : 'Nikmati potongan biaya layanan platform 50% di setiap transaksi serta perlindungan Escrow prioritas.'}
                </p>
              </div>
              {profile.isPremium && (
                <span className="badge badge-green">
                  Aktif ({profile.premiumPlan})
                </span>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, margin: '20px 0' }}>
              {(isProvider
                ? [
                    ['Prioritas katalog', 'Layanan Anda tampil di posisi atas pencarian dengan lencana PRO.'],
                    ['Komisi turun 50%', 'Potongan platform turun dari 10% menjadi hanya 5%.'],
                    ['Lencana terverifikasi', 'Meningkatkan kepercayaan calon pelanggan saat memilih jasa.'],
                  ]
                : [
                    ['Biaya admin 50% lebih hemat', 'Biaya layanan turun dari 10% menjadi 5% di setiap pesanan.'],
                    ['Escrow prioritas', 'Perlindungan dana penuh selama pengerjaan pesanan berlangsung.'],
                    ['Antrean VIP', 'Pesanan Anda ditandai sebagai Member VIP agar ditangani lebih cepat.'],
                  ]
              ).map(([title, desc]) => (
                <div key={title} style={{ background: 'var(--fv-surface)', padding: 14, borderRadius: 8, border: '1px solid var(--fv-border)', fontSize: '0.86rem' }}>
                  <strong style={{ color: 'var(--fv-text-strong)', display: 'block', marginBottom: 4 }}>{title}</strong>
                  <span className="muted">{desc}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginTop: 8 }}>
              <div>
                <label className="form-label">Pilih paket</label>
                <select
                  className="input"
                  value={selectedPlan}
                  onChange={(e) => setSelectedPlan(e.target.value)}
                >
                  <option value="Bulanan">Bulanan — Rp49.000 / bulan</option>
                  <option value="Tahunan">Tahunan — Rp399.000 / tahun (Hemat 32%)</option>
                </select>
              </div>
              <div>
                <label className="form-label">Metode pembayaran</label>
                <select
                  className="input"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="QRIS SkillMart">QRIS SkillMart (Scan Barcode)</option>
                  <option value="Virtual Account Bank">Virtual Account Bank</option>
                  <option value="E-Wallet SkillPay">E-Wallet SkillPay</option>
                </select>
              </div>
            </div>

            <PaymentInfoBox method={paymentMethod} amount={planAmount} />

            <button
              type="button"
              className="btn btn-dark"
              style={{ width: '100%', padding: 12 }}
              disabled={loadingUpgrade}
              onClick={handleUpgrade}
            >
              {loadingUpgrade
                ? 'Memproses pembayaran...'
                : profile.isPremium
                ? `Perpanjang paket (Rp${planAmount.toLocaleString('id-ID')})`
                : `Upgrade ke ${isProvider ? 'Seller PRO' : 'Member VIP'} (Rp${planAmount.toLocaleString('id-ID')})`}
            </button>
          </div>
          )}
        </div>
      )}
    </div>
  );
}
