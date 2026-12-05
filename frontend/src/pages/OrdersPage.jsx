import { useEffect, useState } from 'react';
import { api } from '../api/api';
import { resolveServiceMedia } from '../utils/images';
import PaymentInfoBox from '../components/PaymentInfoBox';

const STATUS_OPTIONS = [
  'Menunggu Konfirmasi',
  'Diterima',
  'Sedang Dikerjakan',
  'Selesai',
  'Dibatalkan',
];

function checkIsProviderOfOrder(ord, currentUser) {
  if (!ord || !currentUser) return false;
  if (currentUser.role === 'admin') return true;
  const prov = ord.provider;
  const provId = prov?._id || prov?.id || (typeof prov === 'string' ? prov : null);
  const userId = currentUser._id || currentUser.id;
  if (provId && userId && String(provId) === String(userId)) return true;
  if (prov?.email && currentUser.email && prov.email.trim().toLowerCase() === currentUser.email.trim().toLowerCase()) return true;
  if (prov?.name && currentUser.name) {
    const pName = prov.name.trim().toLowerCase();
    const uName = currentUser.name.trim().toLowerCase();
    if (pName === uName || pName.includes(uName) || uName.includes(pName)) return true;
  }
  return currentUser.role === 'penyedia';
}

export default function OrdersPage({ user }) {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [revenue, setRevenue] = useState(null);
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [payMethod, setPayMethod] = useState('QRIS SkillMart');

  const isProviderUser = user?.role === 'penyedia';

  const loadOrders = async () => {
    setLoading(true);
    try {
      const [data, revData] = await Promise.all([
        api.getOrders(),
        api.getRevenueSummary().catch(() => null),
      ]);
      setOrders(data);
      setRevenue(revData);
      if (data.length > 0) {
        const chosen = data.find((o) => o._id === selectedOrder?._id) || data[0];
        setSelectedOrder(chosen);
        setPayMethod(chosen.paymentMethod || 'QRIS SkillMart');
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handlePayOrder = async (orderId) => {
    try {
      const res = await api.payOrder(orderId, payMethod);
      setMsg({ type: 'success', text: res.message });
      loadOrders();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await api.updateOrderStatus(orderId, newStatus);
      setMsg({ type: 'success', text: `Status pesanan berhasil diperbarui menjadi "${newStatus}".` });
      loadOrders();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    try {
      await api.createReview({
        orderId: selectedOrder._id,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment,
      });
      setReviewForm({ rating: 5, comment: '' });
      setMsg({ type: 'success', text: 'Ulasan dan rating bintang berhasil dikirim!' });
      loadOrders();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const getBadgeClass = (status) => {
    if (status === 'Selesai') return 'badge-green';
    if (status === 'Dibatalkan') return 'badge-red';
    if (status === 'Sedang Dikerjakan' || status === 'Diterima') return 'badge-blue';
    return 'badge-orange';
  };

  const filteredOrders = orders.filter((o) =>
    statusFilter === 'Semua' ? true : o.status === statusFilter
  );

  const stepIndex = (st) => {
    if (st === 'Selesai') return 4;
    if (st === 'Sedang Dikerjakan') return 3;
    if (st === 'Diterima') return 2;
    return 1;
  };

  const formatRp = (val) => `Rp${Number(val || 0).toLocaleString('id-ID')}`;

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14, marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>
            {isProviderUser ? 'Kelola Pesanan Masuk (Penyedia Jasa)' : 'Pesanan & Pembayaran Saya'}
          </h1>
          <p className="muted">
            {isProviderUser
              ? 'Pantau pesanan pelanggan yang masuk ke layanan Anda dan perbarui status pengerjaannya.'
              : 'Lakukan pembayaran ke Escrow SkillMart, pantau progres pengerjaan, dan berikan rating ulasan.'}
          </p>
        </div>

        {/* Kartu Ringkasan Penghasilan Platform SkillMart (Revisi Dosen No. 2 & 3) */}
        {revenue && (
          <div style={{ background: '#7a1c24', color: '#fff', padding: '12px 18px', borderRadius: 12, display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: '0.84rem' }}>
            <div>
              <span style={{ opacity: 0.8, display: 'block' }}>Komisi Transaksi (10%/5%)</span>
              <strong style={{ fontSize: '1.05rem' }}>{formatRp(revenue.totalFeeRevenue)}</strong>
            </div>
            <div>
              <span style={{ opacity: 0.8, display: 'block' }}>Pendapatan Akun Premium</span>
              <strong style={{ fontSize: '1.05rem' }}>{formatRp(revenue.totalPremiumRevenue)}</strong>
            </div>
            <div style={{ borderLeft: '1px solid rgba(255,255,255,0.25)', paddingLeft: 16 }}>
              <span style={{ opacity: 0.85, display: 'block' }}>Total Penghasilan SkillMart</span>
              <strong style={{ fontSize: '1.15rem', color: '#fde68a' }}>{formatRp(revenue.totalSkillMartIncome)}</strong>
            </div>
          </div>
        )}
      </div>

      <div className="mobile-chips" style={{ display: 'flex', marginBottom: 18 }}>
        {['Semua', ...STATUS_OPTIONS].map((st) => (
          <button
            key={st}
            className={`chip ${statusFilter === st ? 'active' : ''}`}
            onClick={() => setStatusFilter(st)}
          >
            {st}
          </button>
        ))}
      </div>

      {msg.text && (
        <div className={`alert ${msg.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {msg.text}
        </div>
      )}

      {loading ? (
        <p className="muted">Memuat data pesanan...</p>
      ) : filteredOrders.length === 0 ? (
        <div className="card card-padded" style={{ textAlign: 'center', padding: 40 }}>
          <p className="muted">
            {isProviderUser
              ? 'Belum ada pesanan masuk dari pelanggan pada kategori status ini.'
              : 'Belum ada pesanan pada kategori status ini.'}
          </p>
        </div>
      ) : (
        <div className="orders-layout">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredOrders.map((ord) => {
              const media = resolveServiceMedia(ord.service);
              const active = selectedOrder?._id === ord._id;
              const isPaid = ord.paymentStatus === 'Lunas (Escrow SkillMart)';
              return (
                <div
                  key={ord._id}
                  className={`order-list-item ${active ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedOrder(ord);
                    setPayMethod(ord.paymentMethod || 'QRIS SkillMart');
                  }}
                >
                  <img src={media.main} alt={ord.service?.title} className="order-thumb" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                      <span className="muted">#{ord._id.slice(-6).toUpperCase()}</span>
                      <span className={`badge ${getBadgeClass(ord.status)}`}>{ord.status}</span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {ord.service?.title || 'Layanan Jasa'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#4b5563', marginTop: 1 }}>
                      {isProviderUser ? `Pemesan: ${ord.customer?.name || 'Pelanggan'}` : `Penyedia: ${ord.provider?.name || 'Penyedia'}`}
                    </div>
                    <div style={{ fontSize: '0.76rem', marginTop: 2, color: isPaid ? '#15803d' : '#b91c1c', fontWeight: 600 }}>
                      {isPaid ? '✔ Lunas via SkillMart' : '⚠ Belum Dibayar Pelanggan'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {selectedOrder && (() => {
            const basePrice = selectedOrder.servicePrice || selectedOrder.service?.price || 0;
            const feeRate = selectedOrder.platformFeeRate || 10;
            const fee = selectedOrder.platformFee || Math.round((basePrice * feeRate) / 100);
            const total = selectedOrder.totalAmount || basePrice + fee;
            const isPaid = selectedOrder.paymentStatus === 'Lunas (Escrow SkillMart)';
            const isProviderOfThisOrder = checkIsProviderOfOrder(selectedOrder, user);

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div className="card card-padded">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <span className="muted" style={{ fontSize: '0.82rem' }}>
                        KODE PESANAN #{selectedOrder._id.slice(-6).toUpperCase()}
                      </span>
                      <h2 style={{ fontSize: '1.35rem', marginTop: 2 }}>{selectedOrder.service?.title}</h2>
                      <p className="muted">
                        Pelanggan Pemesan: <strong>{selectedOrder.customer?.name}</strong> • Penyedia Jasa: <strong>{selectedOrder.provider?.name}</strong>
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <span className={`badge ${isPaid ? 'badge-green' : 'badge-red'}`} style={{ fontSize: '0.82rem', padding: '5px 12px' }}>
                        {selectedOrder.paymentStatus || 'Belum Dibayar'}
                      </span>
                      <span className={`badge ${getBadgeClass(selectedOrder.status)}`} style={{ fontSize: '0.82rem', padding: '5px 12px' }}>
                        {selectedOrder.status}
                      </span>
                    </div>
                  </div>

                  {/* Rincian Pembayaran & Komisi SkillMart */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, margin: '16px 0', background: '#faf8f5', padding: 12, borderRadius: 10, border: '1px solid #e5e0d8', fontSize: '0.84rem' }}>
                    <div>
                      <span className="muted" style={{ fontSize: '0.74rem', display: 'block' }}>
                        {isProviderOfThisOrder ? 'Pendapatan Bersih Anda' : 'Harga Jasa'}
                      </span>
                      <strong>{formatRp(basePrice)}</strong>
                    </div>
                    <div>
                      <span className="muted" style={{ fontSize: '0.74rem', display: 'block' }}>Komisi SkillMart ({feeRate}%)</span>
                      <strong style={{ color: '#7a1c24' }}>+{formatRp(fee)}</strong>
                    </div>
                    <div>
                      <span className="muted" style={{ fontSize: '0.74rem', display: 'block' }}>Total Dibayar Pelanggan</span>
                      <strong style={{ color: '#15803d' }}>{formatRp(total)}</strong>
                    </div>
                    <div>
                      <span className="muted" style={{ fontSize: '0.74rem', display: 'block' }}>Metode Pilihan Pelanggan</span>
                      <strong>{selectedOrder.paymentMethod || 'QRIS SkillMart'}</strong>
                    </div>
                  </div>

                  {/* JIKA LOGIN SEBAGAI PENYEDIA JASA: Hanya tampilkan info status pembayaran pelanggan (TANPA dropdown metode bayar / no rekening / barcode) */}
                  {isProviderOfThisOrder ? (
                    <div
                      style={{
                        background: isPaid ? '#f0fdf4' : '#fff7ed',
                        border: `1px solid ${isPaid ? '#bbf7d0' : '#fed7aa'}`,
                        padding: 14,
                        borderRadius: 10,
                        marginBottom: 14,
                        fontSize: '0.86rem',
                      }}
                    >
                      {isPaid ? (
                        <>
                          <strong style={{ color: '#15803d' }}>
                            ✔ Pembayaran Pelanggan Telah Diterima di Escrow SkillMart
                          </strong>
                          <p className="muted" style={{ marginTop: 4 }}>
                            Pelanggan (<strong>{selectedOrder.customer?.name}</strong>) telah melunasi pembayaran sebesar{' '}
                            <strong>{formatRp(total)}</strong> melalui <strong>{selectedOrder.paymentMethod}</strong>. Silakan proses pekerjaan dan ubah status pengerjaan di bawah ini.
                          </p>
                        </>
                      ) : (
                        <>
                          <strong style={{ color: '#9a3412' }}>
                            ⏳ Menunggu Pembayaran dari Pelanggan ({selectedOrder.customer?.name})
                          </strong>
                          <p className="muted" style={{ marginTop: 4 }}>
                            Pelanggan ini belum menyelesaikan pembayaran sebesar <strong>{formatRp(total)}</strong> ke Escrow SkillMart. Pesanan baru dapat diubah menjadi <strong>"Selesai"</strong> setelah pelanggan melunasi pembayaran.
                          </p>
                        </>
                      )}
                    </div>
                  ) : (
                    /* JIKA LOGIN SEBAGAI PELANGGAN: Tampilkan pilihan metode pembayaran, Barcode QRIS / No Rekening / E-Wallet, dan tombol Konfirmasi Bayar */
                    !isPaid && (
                      <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', padding: 14, borderRadius: 10, marginBottom: 14 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                          <div>
                            <strong style={{ color: '#9a3412', fontSize: '0.94rem' }}>💳 Pembayaran Pelanggan via Escrow SkillMart</strong>
                            <p className="muted" style={{ fontSize: '0.82rem' }}>
                              Pilih metode pembayaran di bawah untuk menampilkan Barcode QRIS, Nomor Rekening Bank, atau Nomor E-Wallet resmi SkillMart.
                            </p>
                          </div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <select
                              className="input"
                              style={{ width: 'auto', fontSize: '0.85rem' }}
                              value={payMethod}
                              onChange={(e) => setPayMethod(e.target.value)}
                            >
                              <option value="QRIS SkillMart">QRIS SkillMart (Scan Barcode)</option>
                              <option value="Virtual Account Bank">Virtual Account Bank (BCA/Mandiri/BRI)</option>
                              <option value="E-Wallet SkillPay">E-Wallet SkillPay (DANA/GoPay/OVO)</option>
                            </select>
                            <button className="btn btn-primary btn-sm" onClick={() => handlePayOrder(selectedOrder._id)}>
                              Konfirmasi Bayar ({formatRp(total)})
                            </button>
                          </div>
                        </div>

                        {/* Barcode QRIS / Nomor Rekening / Nomor E-Wallet khusus untuk Pelanggan */}
                        <PaymentInfoBox method={payMethod} amount={total} />
                      </div>
                    )
                  )}

                  <div style={{ background: '#f8f9fa', padding: 12, borderRadius: 8, marginBottom: 14 }}>
                    <span className="muted" style={{ fontSize: '0.78rem', display: 'block', marginBottom: 2 }}>Deskripsi kebutuhan pelanggan</span>
                    <p style={{ fontSize: '0.92rem' }}>{selectedOrder.requirementDescription}</p>
                  </div>

                  {/* Hak Akses Ubah Status Pengerjaan: HANYA Penyedia Jasa (Pelanggan hanya melihat status) */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, paddingTop: 8, borderTop: '1px solid #e5e0d8' }}>
                    {isProviderOfThisOrder ? (
                      <>
                        <span className="muted" style={{ fontSize: '0.85rem' }}>
                          🛠️ <strong>Panel Penyedia Jasa — Ubah Status Pengerjaan:</strong>
                        </span>
                        <select
                          className="input"
                          style={{ width: 'auto', fontWeight: 600 }}
                          value={selectedOrder.status}
                          onChange={(e) => handleStatusChange(selectedOrder._id, e.target.value)}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </>
                    ) : (
                      <>
                        <span className="muted" style={{ fontSize: '0.85rem' }}>
                          Status Pengerjaan (diperbarui oleh Penyedia Jasa <strong>{selectedOrder.provider?.name}</strong>):
                        </span>
                        <span className={`badge ${getBadgeClass(selectedOrder.status)}`} style={{ fontSize: '0.88rem', padding: '6px 14px' }}>
                          {selectedOrder.status}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                  <div className="card card-padded">
                    <h3 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Timeline pesanan</h3>
                    {[
                      [1, 'Pesanan & pembayaran SkillMart', isPaid ? 'Dana tersimpan aman di Escrow SkillMart.' : 'Menunggu pembayaran pelanggan.'],
                      [2, 'Pesanan diterima', 'Penyedia mengonfirmasi ruang lingkup & jadwal.'],
                      [3, 'Sedang dikerjakan', 'Penyedia jasa sedang mengerjakan pesanan.'],
                      [4, 'Pesanan selesai', 'Dana diteruskan ke penyedia & komisi masuk ke SkillMart.'],
                    ].map(([idx, title, desc]) => {
                      const done = stepIndex(selectedOrder.status) >= idx && selectedOrder.status !== 'Dibatalkan';
                      return (
                        <div key={idx} style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                          <div
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: '50%',
                              background: done ? '#15803d' : '#e5e7eb',
                              color: done ? '#fff' : '#6b7280',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              flexShrink: 0,
                              marginTop: 2,
                            }}
                          >
                            {done ? '✓' : idx}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{title}</div>
                            <div className="muted" style={{ fontSize: '0.8rem' }}>{desc}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="card card-padded">
                    <h3 style={{ fontSize: '1.05rem', marginBottom: 4 }}>Beri rating &amp; ulasan</h3>
                    <p className="muted" style={{ fontSize: '0.8rem', marginBottom: 12 }}>
                      Pengalamanmu membantu pelanggan lain memilih penyedia jasa terbaik.
                    </p>

                    {isProviderOfThisOrder ? (
                      <div className="alert" style={{ background: '#faf8f5', border: '1px solid #e5e0d8', fontSize: '0.84rem' }}>
                        Ulasan dan rating bintang hanya dapat diisi oleh <strong>Pelanggan</strong> setelah pekerjaan selesai.
                      </div>
                    ) : selectedOrder.status !== 'Selesai' ? (
                      <div className="alert alert-error" style={{ fontSize: '0.84rem' }}>
                        Ulasan dapat diberikan setelah pembayaran <strong>Lunas</strong> dan penyedia jasa mengubah status pesanan menjadi <strong>"Selesai"</strong>.
                      </div>
                    ) : (
                      <form onSubmit={handleReviewSubmit}>
                        <div className="form-group">
                          <label className="form-label">Rating</label>
                          <select
                            className="input"
                            value={reviewForm.rating}
                            onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                          >
                            <option value={5}>★★★★★ (5 - Sangat puas)</option>
                            <option value={4}>★★★★☆ (4 - Puas)</option>
                            <option value={3}>★★★☆☆ (3 - Cukup)</option>
                            <option value={2}>★★☆☆☆ (2 - Kurang)</option>
                            <option value={1}>★☆☆☆☆ (1 - Tidak puas)</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Ulasan</label>
                          <textarea
                            className="input"
                            rows={3}
                            required
                            placeholder="Ceritakan kualitas hasil, ketepatan waktu, dan pengalamanmu..."
                            value={reviewForm.comment}
                            onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                          />
                        </div>
                        <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                          ➤ Kirim ulasan
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
