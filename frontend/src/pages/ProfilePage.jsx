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
      const res = await api.upgradePremium(selectedPlan);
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

  return (
    <div className="container" style={{ maxWidth: 820 }}>
      {msg.text && (
        <div className={`alert ${msg.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {msg.text}
        </div>
      )}

      {!profile ? (
        <p className="muted">Memuat profil...</p>
      ) : (
        <div style={{ display: 'grid', gap: 20 }}>
          <div className="card">
            <div
              style={{
                height: 150,
                backgroundImage: `url(${LOGIN_HERO_IMAGE})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                position: 'relative',
              }}
            >
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(122,28,36,0.68)' }} />
            </div>

            <div className="card-padded" style={{ marginTop: -46, position: 'relative' }}>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 18 }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
                  <img
                    src={getAvatarUrl(profile.name)}
                    alt={profile.name}
                    style={{ width: 84, height: 84, borderRadius: '50%', border: '4px solid #fff', boxShadow: '0 4px 12px rgba(0,0,0,0.12)' }}
                  />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <h2 style={{ fontSize: '1.4rem' }}>{profile.name}</h2>
                      {profile.isPremium && (
                        <span className="badge" style={{ background: '#f59e0b', color: '#fff' }}>
                          ★ {isProvider ? 'SELLER PRO' : 'MEMBER VIP PRO'} ({profile.premiumPlan})
                        </span>
                      )}
                    </div>
                    <span className="badge badge-maroon" style={{ textTransform: 'capitalize' }}>
                      {isProvider ? 'Penyedia Jasa' : 'Pelanggan (Pemesan Jasa)'}
                    </span>
                  </div>
                </div>

                <button className="btn btn-danger btn-sm" onClick={onLogout}>
                  Keluar dari Akun
                </button>
              </div>

              <div style={{ display: 'grid', gap: 10, fontSize: '0.94rem', background: '#faf8f5', padding: 16, borderRadius: 10, border: '1px solid #e5e0d8' }}>
                <div><strong>Alamat Email:</strong> {profile.email}</div>
                <div><strong>Kontak / WhatsApp:</strong> {profile.contact || '-'}</div>
                <div>
                  <strong>{isProvider ? 'Bio & Keahlian Jasa:' : 'Profil Pelanggan:'}</strong>{' '}
                  {profile.bio || (isProvider ? 'Penyedia Jasa Profesional SkillMart' : 'Pelanggan Terdaftar SkillMart')}
                </div>
                <div>
                  <strong>Status Keanggotaan:</strong>{' '}
                  {profile.isPremium
                    ? `Akun Premium ${isProvider ? 'Seller PRO' : 'Member VIP'} (${profile.premiumPlan}) — Aktif hingga ${new Date(profile.premiumUntil).toLocaleDateString('id-ID')}`
                    : 'Akun Reguler (Free)'}
                </div>
              </div>
            </div>
          </div>

          {/* Kartu Langganan Akun Premium (Disesuaikan otomatis berdasarkan Role: Penyedia Jasa vs Pelanggan) */}
          <div className="card card-padded" style={{ border: '2px solid #f59e0b', background: 'linear-gradient(135deg, #fffbeb 0%, #ffffff 100%)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <span className="badge" style={{ background: '#f59e0b', color: '#fff', marginBottom: 6 }}>
                  ★ {isProvider ? 'LANGGANAN KHUSUS PENYEDIA JASA' : 'LANGGANAN KHUSUS PELANGGAN VIP'}
                </span>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 800 }}>
                  {isProvider ? 'SkillMart Seller PRO (Penyedia Jasa)' : 'SkillMart Member VIP (Pelanggan PRO)'}
                </h3>
                <p className="muted" style={{ fontSize: '0.9rem', marginTop: 2 }}>
                  {isProvider
                    ? 'Tingkatkan visibilitas katalog layanan jasamu di urutan teratas dan nikmati potongan komisi platform 50%!'
                    : 'Hemat biaya layanan platform 50% di setiap pemesanan jasa dan nikmati perlindungan Escrow prioritas!'}
                </p>
              </div>
              {profile.isPremium && (
                <span className="badge badge-green" style={{ fontSize: '0.88rem', padding: '6px 14px' }}>
                  ✔ {isProvider ? 'Seller PRO' : 'Member VIP'} Aktif ({profile.premiumPlan})
                </span>
              )}
            </div>

            {isProvider ? (
              /* Benefit Khusus Penyedia Jasa */
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, margin: '16px 0' }}>
                <div style={{ background: '#fff', padding: 12, borderRadius: 10, border: '1px solid #fde68a', fontSize: '0.85rem' }}>
                  <strong>🚀 Prioritas Katalog Utama</strong>
                  <p className="muted" style={{ marginTop: 4 }}>
                    Layanan jasa Anda otomatis tampil di posisi paling atas katalog pencarian dengan lencana ★ PRO.
                  </p>
                </div>
                <div style={{ background: '#fff', padding: 12, borderRadius: 10, border: '1px solid #fde68a', fontSize: '0.85rem' }}>
                  <strong>💰 Potongan Komisi Platform 50%</strong>
                  <p className="muted" style={{ marginTop: 4 }}>
                    Potongan komisi transaksi SkillMart turun dari 10% menjadi hanya 5% sehingga harga jasa Anda lebih bersaing.
                  </p>
                </div>
                <div style={{ background: '#fff', padding: 12, borderRadius: 10, border: '1px solid #fde68a', fontSize: '0.85rem' }}>
                  <strong>✔ Lencana Penyedia Terverifikasi</strong>
                  <p className="muted" style={{ marginTop: 4 }}>
                    Meningkatkan kepercayaan pelanggan untuk memilih dan memesan layanan jasa Anda.
                  </p>
                </div>
              </div>
            ) : (
              /* Benefit Khusus Pelanggan (Pemesan Jasa) */
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, margin: '16px 0' }}>
                <div style={{ background: '#fff', padding: 12, borderRadius: 10, border: '1px solid #fde68a', fontSize: '0.85rem' }}>
                  <strong>💸 Diskon Biaya Admin 50%</strong>
                  <p className="muted" style={{ marginTop: 4 }}>
                    Biaya layanan platform saat Anda memesan jasa apa pun turun dari 10% menjadi hanya 5% di setiap transaksi!
                  </p>
                </div>
                <div style={{ background: '#fff', padding: 12, borderRadius: 10, border: '1px solid #fde68a', fontSize: '0.85rem' }}>
                  <strong>🛡️ Garansi Revisi &amp; Escrow Prioritas</strong>
                  <p className="muted" style={{ marginTop: 4 }}>
                    Dana Anda dilindungi penuh di Escrow SkillMart dengan jaminan pengembalian 100% jika pesanan tidak sesuai.
                  </p>
                </div>
                <div style={{ background: '#fff', padding: 12, borderRadius: 10, border: '1px solid #fde68a', fontSize: '0.85rem' }}>
                  <strong>⚡ Antrean Pesanan Prioritas (VIP)</strong>
                  <p className="muted" style={{ marginTop: 4 }}>
                    Pesanan Anda ditandai sebagai Pelanggan VIP PRO sehingga direspons dan dikerjakan lebih cepat oleh penyedia jasa.
                  </p>
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, marginTop: 12 }}>
              <div>
                <label className="form-label">
                  Pilih Paket {isProvider ? 'Seller PRO' : 'Member VIP'}
                </label>
                <select
                  className="input"
                  style={{ fontWeight: 600 }}
                  value={selectedPlan}
                  onChange={(e) => setSelectedPlan(e.target.value)}
                >
                  <option value="Bulanan">
                    Paket {isProvider ? 'Seller PRO' : 'Member VIP'} Bulanan — Rp49.000 / bulan
                  </option>
                  <option value="Tahunan">
                    Paket {isProvider ? 'Seller PRO' : 'Member VIP'} Tahunan — Rp399.000 / tahun (Hemat 32%)
                  </option>
                </select>
              </div>
              <div>
                <label className="form-label">Metode Pembayaran Langganan</label>
                <select
                  className="input"
                  style={{ fontWeight: 600 }}
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="QRIS SkillMart">QRIS SkillMart (Scan Barcode)</option>
                  <option value="Virtual Account Bank">Virtual Account Bank (BCA/Mandiri/BRI)</option>
                  <option value="E-Wallet SkillPay">E-Wallet SkillPay (DANA/GoPay/OVO)</option>
                </select>
              </div>
            </div>

            {/* Tampilkan Barcode QRIS / Nomor Rekening Bank / Nomor E-Wallet untuk pembayaran Akun Premium */}
            <PaymentInfoBox method={paymentMethod} amount={planAmount} />

            <button
              className="btn btn-primary"
              style={{ background: '#b45309', width: '100%', padding: 12 }}
              disabled={loadingUpgrade}
              onClick={handleUpgrade}
            >
              {loadingUpgrade
                ? 'Memproses Pembayaran...'
                : profile.isPremium
                ? `Perpanjang Paket ${isProvider ? 'Seller PRO' : 'Member VIP'} (Rp${planAmount.toLocaleString('id-ID')})`
                : `★ Bayar & Upgrade ke ${isProvider ? 'Seller PRO' : 'Member VIP'} Sekarang (Rp${planAmount.toLocaleString('id-ID')})`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
