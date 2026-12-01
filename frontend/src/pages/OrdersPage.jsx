import { useEffect, useState } from 'react';
import { api } from '../api/api';
import { resolveServiceMedia } from '../utils/images';

const STATUS_OPTIONS = [
  'Menunggu Konfirmasi',
  'Diterima',
  'Sedang Dikerjakan',
  'Selesai',
  'Dibatalkan',
];

export default function OrdersPage({ user }) {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await api.getOrders();
      setOrders(data);
      if (data.length > 0) {
        setSelectedOrder((prev) => data.find((o) => o._id === prev?._id) || data[0]);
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

  return (
    <div className="container">
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Pesanan Saya</h1>
        <p className="muted">Pantau progres pengerjaan, lihat riwayat, dan bagikan ulasan pengalamanmu.</p>
      </div>

      {/* Filter Tabs (Gambar 5 Proposal) */}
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
          <p className="muted">Belum ada pesanan pada kategori status ini.</p>
        </div>
      ) : (
        <div className="orders-layout">
          {/* Left column: Order list with photos */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredOrders.map((ord) => {
              const media = resolveServiceMedia(ord.service);
              const active = selectedOrder?._id === ord._id;
              return (
                <div
                  key={ord._id}
                  className={`order-list-item ${active ? 'active' : ''}`}
                  onClick={() => setSelectedOrder(ord)}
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
                    <div className="muted" style={{ fontSize: '0.8rem' }}>
                      {ord.provider?.name || 'Penyedia Jasa'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right column: Selected order details, timeline, & review box (Gambar 5 Proposal) */}
          {selectedOrder && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="card card-padded">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <span className="muted" style={{ fontSize: '0.82rem' }}>
                      KODE PESANAN #{selectedOrder._id.slice(-6).toUpperCase()}
                    </span>
                    <h2 style={{ fontSize: '1.35rem', marginTop: 2 }}>{selectedOrder.service?.title}</h2>
                    <p className="muted">
                      Pelanggan: <strong>{selectedOrder.customer?.name}</strong> • Penyedia: <strong>{selectedOrder.provider?.name}</strong>
                    </p>
                  </div>
                  <span className={`badge ${getBadgeClass(selectedOrder.status)}`} style={{ fontSize: '0.85rem', padding: '5px 12px' }}>
                    {selectedOrder.status}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, margin: '16px 0', background: '#faf8f5', padding: 12, borderRadius: 10, border: '1px solid #e5e0d8' }}>
                  <div>
                    <span className="muted" style={{ fontSize: '0.76rem', display: 'block' }}>Tanggal Pengajuan</span>
                    <strong>{new Date(selectedOrder.createdAt || Date.now()).toLocaleDateString('id-ID')}</strong>
                  </div>
                  <div>
                    <span className="muted" style={{ fontSize: '0.76rem', display: 'block' }}>Target Jadwal</span>
                    <strong>{new Date(selectedOrder.scheduledDate).toLocaleDateString('id-ID')}</strong>
                  </div>
                  <div>
                    <span className="muted" style={{ fontSize: '0.76rem', display: 'block' }}>Harga Disepakati</span>
                    <strong style={{ color: '#7a1c24' }}>Rp{Number(selectedOrder.service?.price || 0).toLocaleString('id-ID')}</strong>
                  </div>
                </div>

                <div style={{ background: '#f8f9fa', padding: 12, borderRadius: 8, marginBottom: 14 }}>
                  <span className="muted" style={{ fontSize: '0.78rem', display: 'block', marginBottom: 2 }}>Deskripsi kebutuhan</span>
                  <p style={{ fontSize: '0.92rem' }}>{selectedOrder.requirementDescription}</p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                  <span className="muted" style={{ fontSize: '0.85rem' }}>Ubah Status Pengerjaan:</span>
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
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                {/* Timeline Pesanan */}
                <div className="card card-padded">
                  <h3 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Timeline pesanan</h3>
                  {[
                    [1, 'Pesanan diajukan', 'Kebutuhan dan jadwal dikirim ke penyedia.'],
                    [2, 'Pesanan diterima', 'Penyedia mengonfirmasi ruang lingkup & jadwal.'],
                    [3, 'Sedang dikerjakan', 'Penyedia jasa sedang mengerjakan pesanan.'],
                    [4, 'Pesanan selesai', 'Pekerjaan telah diselesaikan sesuai jadwal.'],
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

                {/* Form Rating & Ulasan */}
                <div className="card card-padded">
                  <h3 style={{ fontSize: '1.05rem', marginBottom: 4 }}>Beri rating &amp; ulasan</h3>
                  <p className="muted" style={{ fontSize: '0.8rem', marginBottom: 12 }}>
                    Pengalamanmu membantu pelanggan lain memilih penyedia jasa terbaik.
                  </p>

                  {selectedOrder.status !== 'Selesai' ? (
                    <div className="alert alert-error" style={{ fontSize: '0.84rem' }}>
                      Ubah status pesanan menjadi <strong>"Selesai"</strong> terlebih dahulu untuk memberikan rating &amp; ulasan.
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
          )}
        </div>
      )}
    </div>
  );
}
