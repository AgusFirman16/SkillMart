import { useEffect, useState } from 'react';
import { api } from '../api/api';
import { resolveServiceMedia } from '../utils/images';
import { getDemoOrdersForUser, payDemoOrder, updateDemoOrderStatus } from '../utils/demoOrders';
import PaymentInfoBox from '../components/PaymentInfoBox';

const STATUS_OPTIONS = [
  'Menunggu Konfirmasi',
  'Diterima',
  'Sedang Dikerjakan',
  'Selesai',
  'Dibatalkan',
];

const ALLOWED_TRANSITIONS = {
  'Menunggu Konfirmasi': ['Diterima', 'Dibatalkan'],
  'Diterima': ['Sedang Dikerjakan', 'Dibatalkan'],
  'Sedang Dikerjakan': ['Selesai', 'Dibatalkan'],
  'Selesai': [],
  'Dibatalkan': [],
};

function checkIsProviderOfOrder(ord, currentUser) {
  if (!ord || !currentUser) return false;
  if (currentUser.role === 'admin') return true;
  // Pesanan Demo Katalog dapat dikelola oleh akun penyedia jasa untuk keperluan simulasi alur status
  if (ord.isDemo && currentUser.role === 'penyedia') return true;
  const prov = ord.provider;
  const provId = prov?._id || prov?.id || (typeof prov === 'string' ? prov : null);
  const userId = currentUser._id || currentUser.id;
  if (provId && userId && String(provId) === String(userId)) return true;
  if (prov?.email && currentUser.email && prov.email.trim().toLowerCase() === currentUser.email.trim().toLowerCase()) return true;
  return false;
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
  const isAdminUser = user?.role === 'admin';

  const loadOrders = async () => {
    setLoading(true);
    let apiOrders = [];
    let apiError = '';
    try {
      const [ordersRes, revData] = await Promise.all([
        api.getOrders().catch((err) => {
          apiError = err.message || 'Gagal memuat pesanan dari server.';
          return [];
        }),
        api.getRevenueSummary().catch(() => null),
      ]);
      apiOrders = Array.isArray(ordersRes) ? ordersRes : [];
      setRevenue(revData);

      const demoOrders = getDemoOrdersForUser(user);
      const merged = [...demoOrders, ...apiOrders].sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
      setOrders(merged);
      if (merged.length > 0) {
        const chosen = merged.find((o) => o._id === selectedOrder?._id) || merged[0];
        setSelectedOrder(chosen);
        setPayMethod(chosen.paymentMethod || 'QRIS SkillMart');
      } else {
        setSelectedOrder(null);
      }

      if (apiError) {
        setMsg({ type: 'error', text: `Koneksi pesanan server bermasalah: ${apiError}` });
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [user?._id, user?.email, user?.role]);

  const handlePayOrder = async (orderId) => {
    try {
      const target = orders.find((o) => o._id === orderId);
      if (target?.isDemo) {
        payDemoOrder(orderId, payMethod);
        setMsg({ type: 'success', text: `Pembayaran pesanan via ${payMethod} berhasil dikonfirmasi.` });
        loadOrders();
        return;
      }
      const res = await api.payOrder(orderId, payMethod);
      setMsg({ type: 'success', text: res.message });
      loadOrders();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      const target = orders.find((o) => o._id === orderId);
      if (target?.isDemo) {
        updateDemoOrderStatus(orderId, newStatus);
        setMsg({ type: 'success', text: `Status pesanan demo diperbarui menjadi "${newStatus}".` });
        loadOrders();
        return;
      }
      await api.updateOrderStatus(orderId, newStatus);
      setMsg({ type: 'success', text: `Status pesanan diperbarui menjadi "${newStatus}".` });
      loadOrders();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    if (selectedOrder.isDemo) {
      setReviewForm({ rating: 5, comment: '' });
      setMsg({ type: 'success', text: 'Ulasan untuk pesanan demo berhasil disimpan.' });
      return;
    }
    try {
      await api.createReview({
        orderId: selectedOrder._id,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment,
      });
      setReviewForm({ rating: 5, comment: '' });
      setMsg({ type: 'success', text: 'Ulasan dan rating bintang berhasil dikirim.' });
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--fv-text-strong)', letterSpacing: '-0.02em' }}>
            {isAdminUser ? 'Semua pesanan & pendapatan SkillMart' : isProviderUser ? 'Kelola pesanan masuk' : 'Pesanan saya'}
          </h1>
          <p className="muted" style={{ marginTop: 4 }}>
            {isAdminUser
              ? 'Pantau seluruh transaksi Escrow, komisi platform (10%/5%), dan pendapatan langganan PRO/VIP.'
              : isProviderUser
              ? 'Pantau pesanan pelanggan yang masuk dan perbarui progres pengerjaan.'
              : 'Lakukan pembayaran ke Escrow SkillMart, pantau progres, dan berikan ulasan.'}
          </p>
        </div>

        {/* Revenue Summary Card (Fiverr Dashboard Strip) */}
        {revenue && (
          <div
            style={{
              background: 'var(--fv-surface)',
              border: '1px solid var(--fv-border)',
              borderRadius: 8,
              padding: '12px 20px',
              display: 'flex',
              gap: 24,
              flexWrap: 'wrap',
              fontSize: '0.84rem',
            }}
          >
            <div>
              <span className="muted" style={{ display: 'block', fontSize: '0.76rem' }}>Komisi transaksi</span>
              <strong style={{ fontSize: '1rem', color: 'var(--fv-text-strong)' }}>{formatRp(revenue.totalFeeRevenue)}</strong>
            </div>
            <div>
              <span className="muted" style={{ display: 'block', fontSize: '0.76rem' }}>Pendapatan PRO</span>
              <strong style={{ fontSize: '1rem', color: 'var(--fv-text-strong)' }}>{formatRp(revenue.totalPremiumRevenue)}</strong>
            </div>
            <div style={{ borderLeft: '1px solid var(--fv-border)', paddingLeft: 20 }}>
              <span className="muted" style={{ display: 'block', fontSize: '0.76rem' }}>Total SkillMart</span>
              <strong style={{ fontSize: '1.05rem', color: 'var(--fv-accent-bright)' }}>{formatRp(revenue.totalSkillMartIncome)}</strong>
            </div>
          </div>
        )}
      </div>

      {/* Fiverr Underline Status Tabs */}
      <div className="fv-tabs">
        {['Semua', ...STATUS_OPTIONS].map((st) => (
          <button
            key={st}
            type="button"
            className={`fv-tab ${statusFilter === st ? 'active' : ''}`}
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
        <div className="card card-padded" style={{ textAlign: 'center', padding: 48 }}>
          <p className="muted">
            {isProviderUser
              ? 'Belum ada pesanan masuk pada status ini.'
              : 'Belum ada pesanan pada status ini.'}
          </p>
        </div>
      ) : (
        <div className="orders-layout">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0, width: '100%' }}>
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
                  <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, fontSize: '0.75rem' }}>
                      <span className="muted">#{ord._id.slice(-6).toUpperCase()}</span>
                      <span className={`badge ${getBadgeClass(ord.status)}`}>{ord.status}</span>
                    </div>
                    <div
                      style={{
                        fontWeight: 700,
                        color: 'var(--fv-text-strong)',
                        fontSize: '0.94rem',
                        lineHeight: 1.35,
                        marginTop: 4,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {ord.service?.title || 'Layanan Jasa'}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--fv-muted)', marginTop: 2 }}>
                      {isProviderUser ? `Pemesan: ${ord.customer?.name || 'Pelanggan'}` : `Penyedia: ${ord.provider?.name || 'Penyedia'}`}
                    </div>
                    <div style={{ fontSize: '0.76rem', marginTop: 2, color: isPaid ? 'var(--fv-success)' : ord.paymentStatus === 'Dikembalikan (Refund)' ? 'var(--fv-orange)' : 'var(--fv-danger)', fontWeight: 600 }}>
                      {isPaid ? 'Lunas via Escrow' : ord.paymentStatus === 'Dikembalikan (Refund)' ? 'Dana dikembalikan (Refund)' : ord.status === 'Dibatalkan' ? 'Dibatalkan' : 'Menunggu pembayaran'}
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0, width: '100%' }}>
                <div className="card card-padded">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                    <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                      <span className="muted" style={{ fontSize: '0.8rem' }}>
                        Pesanan #{selectedOrder._id.slice(-6).toUpperCase()}
                      </span>
                      <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--fv-text-strong)', marginTop: 2 }}>
                        {selectedOrder.service?.title}
                      </h2>
                      <p className="muted" style={{ marginTop: 4 }}>
                        Pelanggan: <strong>{selectedOrder.customer?.name}</strong> | Penyedia: <strong>{selectedOrder.provider?.name}</strong>
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {selectedOrder.isDemo && (
                        <span className="badge badge-maroon">Demo Katalog</span>
                      )}
                      <span className={`badge ${isPaid ? 'badge-green' : 'badge-red'}`}>
                        {selectedOrder.paymentStatus || 'Belum dibayar'}
                      </span>
                      <span className={`badge ${getBadgeClass(selectedOrder.status)}`}>
                        {selectedOrder.status}
                      </span>
                    </div>
                  </div>

                  {/* Price Breakdown */}
                  <div
                    className="order-price-grid"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
                      gap: 12,
                      margin: '20px 0',
                      background: 'var(--fv-surface)',
                      padding: 14,
                      borderRadius: 8,
                      border: '1px solid var(--fv-border)',
                      fontSize: '0.86rem',
                    }}
                  >
                    <div>
                      <span className="muted" style={{ fontSize: '0.76rem', display: 'block' }}>
                        {isProviderOfThisOrder ? 'Pendapatan bersih' : 'Harga jasa'}
                      </span>
                      <strong style={{ color: 'var(--fv-text-strong)' }}>{formatRp(basePrice)}</strong>
                    </div>
                    <div>
                      <span className="muted" style={{ fontSize: '0.76rem', display: 'block' }}>Komisi SkillMart ({feeRate}%)</span>
                      <strong style={{ color: 'var(--fv-text-strong)' }}>+{formatRp(fee)}</strong>
                    </div>
                    <div>
                      <span className="muted" style={{ fontSize: '0.76rem', display: 'block' }}>Total bayar</span>
                      <strong style={{ color: 'var(--fv-accent-bright)' }}>{formatRp(total)}</strong>
                    </div>
                    <div>
                      <span className="muted" style={{ fontSize: '0.76rem', display: 'block' }}>Metode</span>
                      <strong style={{ color: 'var(--fv-text-strong)' }}>{selectedOrder.paymentMethod || 'QRIS SkillMart'}</strong>
                    </div>
                  </div>

                  {/* Payment Panel */}
                  {isProviderOfThisOrder ? (
                    <div
                      style={{
                        background: isPaid ? 'var(--fv-success-bg)' : 'var(--fv-orange-bg)',
                        border: `1px solid ${isPaid ? 'rgba(74,222,128,0.35)' : 'rgba(251,146,60,0.35)'}`,
                        padding: 14,
                        borderRadius: 8,
                        marginBottom: 16,
                        fontSize: '0.88rem',
                      }}
                    >
                      {isPaid ? (
                        <>
                          <strong style={{ color: 'var(--fv-success)' }}>Pembayaran diterima di Escrow SkillMart</strong>
                          <p className="muted" style={{ marginTop: 4 }}>
                            <strong>{selectedOrder.customer?.name}</strong> telah melunasi <strong>{formatRp(total)}</strong> via <strong>{selectedOrder.paymentMethod}</strong>.
                          </p>
                        </>
                      ) : (
                        <>
                          <strong style={{ color: 'var(--fv-orange)' }}>Menunggu pembayaran pelanggan</strong>
                          <p className="muted" style={{ marginTop: 4 }}>
                            <strong>{selectedOrder.customer?.name}</strong> belum melunasi <strong>{formatRp(total)}</strong>. Status "Selesai" dapat dipilih setelah pembayaran lunas.
                          </p>
                        </>
                      )}
                    </div>
                  ) : (
                    !isPaid && selectedOrder.status !== 'Dibatalkan' && selectedOrder.paymentStatus !== 'Dikembalikan (Refund)' && (
                      <div style={{ background: 'var(--fv-surface)', border: '1px solid var(--fv-border)', padding: 16, borderRadius: 8, marginBottom: 16 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                          <div>
                            <strong style={{ color: 'var(--fv-text-strong)', fontSize: '0.94rem' }}>Selesaikan pembayaran Escrow</strong>
                            <p className="muted" style={{ fontSize: '0.82rem' }}>
                              Pilih metode untuk melihat QRIS atau nomor rekening resmi SkillMart.
                            </p>
                          </div>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <select
                              className="input"
                              style={{ width: 'auto', fontSize: '0.85rem' }}
                              value={payMethod}
                              onChange={(e) => setPayMethod(e.target.value)}
                            >
                              <option value="QRIS SkillMart">QRIS SkillMart</option>
                              <option value="Virtual Account Bank">Virtual Account Bank</option>
                              <option value="E-Wallet SkillPay">E-Wallet SkillPay</option>
                            </select>
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => handlePayOrder(selectedOrder._id)}>
                              Konfirmasi bayar ({formatRp(total)})
                            </button>
                          </div>
                        </div>

                        <PaymentInfoBox method={payMethod} amount={total} />
                      </div>
                    )
                  )}

                  <div style={{ background: 'var(--fv-surface)', padding: 14, borderRadius: 8, marginBottom: 16, border: '1px solid var(--fv-border)' }}>
                    <span className="muted" style={{ fontSize: '0.78rem', display: 'block', marginBottom: 4 }}>
                      Deskripsi kebutuhan pelanggan
                    </span>
                    <p style={{ fontSize: '0.94rem', color: 'var(--fv-text)' }}>{selectedOrder.requirementDescription}</p>
                  </div>

                  {/* Status Control */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingTop: 14, borderTop: '1px solid var(--fv-border)' }}>
                    {isProviderOfThisOrder ? (
                      <>
                        <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--fv-text-strong)' }}>
                          Ubah status pengerjaan
                        </span>
                        <select
                          className="input"
                          style={{ width: 'auto', fontWeight: 600 }}
                          value={selectedOrder.status}
                          disabled={(ALLOWED_TRANSITIONS[selectedOrder.status] || []).length === 0}
                          onChange={(e) => handleStatusChange(selectedOrder._id, e.target.value)}
                        >
                          {[selectedOrder.status, ...(ALLOWED_TRANSITIONS[selectedOrder.status] || [])].map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </>
                    ) : (
                      <>
                        <span className="muted" style={{ fontSize: '0.88rem' }}>
                          Status pengerjaan oleh <strong>{selectedOrder.provider?.name}</strong>
                        </span>
                        <span className={`badge ${getBadgeClass(selectedOrder.status)}`} style={{ fontSize: '0.86rem', padding: '5px 12px' }}>
                          {selectedOrder.status}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Timeline & Review */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
                  <div className="card card-padded">
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--fv-text-strong)', marginBottom: 16 }}>
                      Timeline pesanan
                    </h3>
                    {[
                      [1, 'Pesanan & pembayaran', isPaid ? 'Dana tersimpan aman di Escrow SkillMart.' : 'Menunggu pembayaran pelanggan.'],
                      [2, 'Pesanan diterima', 'Penyedia mengonfirmasi ruang lingkup & jadwal.'],
                      [3, 'Sedang dikerjakan', 'Penyedia jasa sedang mengerjakan pesanan.'],
                      [4, 'Pesanan selesai', 'Dana diteruskan ke penyedia & komisi tercatat.'],
                    ].map(([idx, title, desc]) => {
                      const done = stepIndex(selectedOrder.status) >= idx && selectedOrder.status !== 'Dibatalkan';
                      return (
                        <div key={idx} style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
                          <div
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: '50%',
                              background: done ? 'var(--fv-accent)' : 'var(--fv-surface-alt)',
                              color: done ? '#fff' : 'var(--fv-muted)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              flexShrink: 0,
                              marginTop: 2,
                            }}
                          >
                            {done ? '✓' : idx}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--fv-text-strong)' }}>{title}</div>
                            <div className="muted" style={{ fontSize: '0.82rem' }}>{desc}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="card card-padded">
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--fv-text-strong)', marginBottom: 4 }}>
                      Beri rating &amp; ulasan
                    </h3>
                    <p className="muted" style={{ fontSize: '0.82rem', marginBottom: 14 }}>
                      Ulasan Anda membantu pengguna lain memilih layanan terbaik.
                    </p>

                    {isProviderOfThisOrder ? (
                      <div className="alert" style={{ background: 'var(--fv-surface)', border: '1px solid var(--fv-border)', fontSize: '0.85rem' }}>
                        Ulasan hanya dapat dikirim oleh pelanggan setelah pekerjaan selesai.
                      </div>
                    ) : selectedOrder.status !== 'Selesai' ? (
                      <div className="alert alert-error" style={{ fontSize: '0.85rem' }}>
                        Ulasan tersedia setelah pembayaran lunas dan status pesanan menjadi "Selesai".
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
                            <option value={5}>5 - Sangat puas</option>
                            <option value={4}>4 - Puas</option>
                            <option value={3}>3 - Cukup</option>
                            <option value={2}>2 - Kurang</option>
                            <option value={1}>1 - Tidak puas</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Ulasan</label>
                          <textarea
                            className="input"
                            rows={3}
                            required
                            placeholder="Ceritakan kualitas hasil dan ketepatan waktu..."
                            value={reviewForm.comment}
                            onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                          />
                        </div>
                        <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                          Kirim ulasan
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
