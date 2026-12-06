import { useEffect, useState } from 'react';
import { api } from '../api/api';
import {
  PRESET_IMAGES,
  resolveServiceMedia,
  saveCustomServiceImage,
  getAvatarUrl,
} from '../utils/images';
import PaymentInfoBox from '../components/PaymentInfoBox';

// Fungsi pengecekan berlapis: apakah jasa ini milik user yang sedang login (cek _id, email, nama sama, atau potongan nama seperti "Agus" & "Agus Firman")
function checkIsOwnService(svc, currentUser) {
  if (!currentUser || !svc) return false;
  const providerObj = svc.provider;
  const providerId = providerObj?._id || providerObj?.id || (typeof providerObj === 'string' ? providerObj : null);
  const userId = currentUser._id || currentUser.id;

  if (providerId && userId && String(providerId) === String(userId)) {
    return true;
  }
  if (
    providerObj?.email &&
    currentUser.email &&
    providerObj.email.trim().toLowerCase() === currentUser.email.trim().toLowerCase()
  ) {
    return true;
  }
  if (providerObj?.name && currentUser.name) {
    const pName = providerObj.name.trim().toLowerCase();
    const uName = currentUser.name.trim().toLowerCase();
    if (pName === uName || pName.includes(uName) || uName.includes(pName)) {
      return true;
    }
  }
  return false;
}

export default function CatalogPage({ user, onRequireLogin, onOrderSuccess }) {
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [selectedCat, setSelectedCat] = useState('');
  const [search, setSearch] = useState('');
  const [priceFilter, setPriceFilter] = useState('all');
  const [minRating, setMinRating] = useState(0);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });

  // Full detail view state
  const [detailService, setDetailService] = useState(null);
  const [serviceReviews, setServiceReviews] = useState([]);
  const [orderForm, setOrderForm] = useState({
    requirementDescription: '',
    scheduledDate: '',
    paymentMethod: 'QRIS SkillMart',
    payNow: true,
  });

  // Add / Edit Service Modal
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [serviceForm, setServiceForm] = useState({
    category: '',
    title: '',
    description: '',
    price: '',
    estimatedDays: '2-3 hari kerja',
    imageUrl: '',
  });

  // Add Category Modal
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', description: '' });

  const loadData = async (catId = selectedCat, query = search) => {
    setLoading(true);
    try {
      const [cats, svcs] = await Promise.all([
        api.getCategories(),
        api.getServices({ category: catId, search: query }),
      ]);
      setCategories(cats);
      setServices(svcs);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData('', '');
  }, []);

  const handleFilterCategory = (catId) => {
    setSelectedCat(catId);
    setDetailService(null);
    loadData(catId, search);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setDetailService(null);
    loadData(selectedCat, search);
  };

  const openDetail = async (svc) => {
    setDetailService(svc);
    setOrderForm({
      requirementDescription: '',
      scheduledDate: '',
      paymentMethod: 'QRIS SkillMart',
      payNow: true,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const [fullSvc, revs] = await Promise.all([
        api.getServiceById(svc._id),
        api.getReviewsByService(svc._id),
      ]);
      setDetailService(fullSvc);
      setServiceReviews(revs);
    } catch {
      setServiceReviews([]);
    }
  };

  const handleOrderSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }

    const isOwn = checkIsOwnService(detailService, user);
    const isProviderRole = user?.role === 'penyedia';

    if (isOwn || isProviderRole) {
      setMsg({
        type: 'error',
        text: 'Penyedia jasa tidak dapat menggunakan atau memesan layanan jasanya sendiri! Silakan gunakan akun Pelanggan lain.',
      });
      return;
    }

    try {
      await api.createOrder({
        serviceId: detailService._id,
        requirementDescription: orderForm.requirementDescription,
        scheduledDate: orderForm.scheduledDate,
        paymentMethod: orderForm.paymentMethod,
        payNow: orderForm.payNow,
      });
      setDetailService(null);
      setMsg({ type: 'success', text: 'Pesanan & pembayaran via SkillMart berhasil dibuat!' });
      onOrderSuccess();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const openAddService = () => {
    setEditingService(null);
    setServiceForm({
      category: categories[0]?._id || '',
      title: '',
      description: '',
      price: '',
      estimatedDays: '2-3 hari kerja',
      imageUrl: '',
    });
    setShowServiceModal(true);
  };

  const openEditService = (svc) => {
    const media = resolveServiceMedia(svc);
    setEditingService(svc);
    setServiceForm({
      category: svc.category?._id || svc.category || '',
      title: svc.title,
      description: svc.description,
      price: svc.price,
      estimatedDays: svc.estimatedDays || '2-3 hari kerja',
      imageUrl: media.main,
    });
    setShowServiceModal(true);
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        category: serviceForm.category,
        title: serviceForm.title,
        description: serviceForm.description,
        price: Number(serviceForm.price),
        estimatedDays: serviceForm.estimatedDays,
      };
      if (editingService) {
        const updated = await api.updateService(editingService._id, payload);
        if (serviceForm.imageUrl) saveCustomServiceImage(updated._id, serviceForm.imageUrl);
        setMsg({ type: 'success', text: 'Layanan jasa berhasil diperbarui.' });
      } else {
        const created = await api.createService(payload);
        if (serviceForm.imageUrl) saveCustomServiceImage(created._id, serviceForm.imageUrl);
        setMsg({ type: 'success', text: 'Layanan jasa baru berhasil ditambahkan.' });
      }
      setShowServiceModal(false);
      loadData();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const handleDeleteService = async (id) => {
    if (!window.confirm('Yakin ingin menghapus layanan jasa ini?')) return;
    try {
      await api.deleteService(id);
      setMsg({ type: 'success', text: 'Layanan jasa berhasil dihapus.' });
      if (detailService?._id === id) setDetailService(null);
      loadData();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      await api.createCategory(catForm);
      setCatForm({ name: '', description: '' });
      setShowCategoryModal(false);
      setMsg({ type: 'success', text: 'Kategori baru berhasil ditambahkan.' });
      loadData();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const formatRp = (val) => `Rp${Number(val || 0).toLocaleString('id-ID')}`;

  const filteredServices = services.filter((s) => {
    if (priceFilter === 'low' && s.price >= 100000) return false;
    if (priceFilter === 'mid' && (s.price < 100000 || s.price > 500000)) return false;
    if (priceFilter === 'high' && s.price <= 500000) return false;
    if (minRating > 0 && (s.ratingAverage || 0) < minRating) return false;
    return true;
  });

  if (detailService) {
    const media = resolveServiceMedia(detailService);
    const isOwnService = checkIsOwnService(detailService, user);
    const isProviderRole = user?.role === 'penyedia';
    const isBlockedFromOrdering = isOwnService || isProviderRole;
    const isProviderPremium = Boolean(detailService.provider?.isPremium);
    const isCustomerPremium = Boolean(user?.isPremium);
    const hasFeeDiscount = isProviderPremium || isCustomerPremium;
    const basePrice = Number(detailService.price || 0);
    const feeRate = hasFeeDiscount ? 5 : 10;
    const platformFee = Math.round((basePrice * feeRate) / 100);
    const totalPay = basePrice + platformFee;

    return (
      <div className="container">
        {msg.text && (
          <div className={`alert ${msg.type === 'error' ? 'alert-error' : 'alert-success'}`}>
            {msg.text}
          </div>
        )}

        <div style={{ marginBottom: 14, fontSize: '0.9rem' }}>
          <button
            onClick={() => setDetailService(null)}
            style={{ background: 'none', border: 'none', color: '#7a1c24', fontWeight: 700, cursor: 'pointer' }}
          >
            ← Kembali ke Katalog Jasa
          </button>
          <span className="muted"> / {detailService.category?.name || 'Layanan'} / {detailService.title}</span>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span className="badge badge-maroon">{detailService.category?.name || 'Layanan Profesional'}</span>
          {isProviderPremium && (
            <span className="badge" style={{ background: '#fef3c7', color: '#b45309', border: '1px solid #f59e0b' }}>
              ★ PENYEDIA PREMIUM (PRO)
            </span>
          )}
        </div>

        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginTop: 6 }}>{detailService.title}</h1>
        <p className="muted" style={{ marginTop: 4 }}>
          ★ <strong>{detailService.ratingAverage || '5.0'}</strong> ({detailService.totalReviews || serviceReviews.length} ulasan) • Estimasi {detailService.estimatedDays}
        </p>

        <div className="detail-gallery-grid">
          <img src={media.main} alt={detailService.title} className="detail-main-img" />
          <div className="detail-side-imgs">
            <img src={media.gallery[0]} alt="Preview 1" className="detail-side-img" />
            <img src={media.gallery[1]} alt="Preview 2" className="detail-side-img" />
          </div>
        </div>

        <div className="detail-grid">
          <div>
            <div className="card card-padded" style={{ marginBottom: 18 }}>
              <h3 style={{ marginBottom: 8 }}>Tentang jasa ini</h3>
              <p style={{ color: '#374151', lineHeight: 1.65 }}>{detailService.description}</p>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 16, paddingTop: 14, borderTop: '1px solid #e5e0d8', fontSize: '0.88rem' }}>
                <div>⏱ <strong>Estimasi pengerjaan:</strong> {detailService.estimatedDays}</div>
                <div>🛡️ <strong>Pembayaran Aman:</strong> Escrow SkillMart</div>
                <div>✅ <strong>Status:</strong> Tersedia</div>
              </div>
            </div>

            <div className="card card-padded" style={{ marginBottom: 18 }}>
              <h3 style={{ marginBottom: 12 }}>Penyedia jasa</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <img
                  src={getAvatarUrl(detailService.provider?.name)}
                  alt={detailService.provider?.name}
                  style={{ width: 56, height: 56, borderRadius: '50%' }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                    {detailService.provider?.name || 'Penyedia Jasa SkillMart'}
                    {isProviderPremium && (
                      <span className="badge" style={{ background: '#fef3c7', color: '#b45309' }}>★ PRO</span>
                    )}
                  </div>
                  <div className="muted">{detailService.provider?.bio || 'Spesialis & Praktisi Berpengalaman'}</div>
                  <div style={{ fontSize: '0.84rem', marginTop: 4 }}>
                    📞 {detailService.provider?.contact || '-'} • ✉️ {detailService.provider?.email || '-'}
                  </div>
                </div>
              </div>

              <h4 style={{ marginTop: 18, fontSize: '0.95rem' }}>Portofolio pilihan</h4>
              <div className="portfolio-grid">
                {media.gallery.map((gUrl, idx) => (
                  <img key={idx} src={gUrl} alt={`Portofolio ${idx + 1}`} className="portfolio-img" />
                ))}
              </div>
            </div>

            <div className="card card-padded">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3>Ulasan pelanggan ({serviceReviews.length})</h3>
                <span style={{ color: '#b45309', fontWeight: 800, fontSize: '1.1rem' }}>
                  ★ {detailService.ratingAverage || '5.0'}
                </span>
              </div>
              {serviceReviews.length === 0 ? (
                <p className="muted">Belum ada ulasan untuk layanan ini.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {serviceReviews.map((rev) => (
                    <div key={rev._id} style={{ background: '#faf8f5', padding: 14, borderRadius: 10, border: '1px solid #e5e0d8' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <img src={getAvatarUrl(rev.customer?.name)} alt="" style={{ width: 28, height: 28, borderRadius: '50%' }} />
                          <strong>{rev.customer?.name || 'Pelanggan'}</strong>
                        </div>
                        <span style={{ color: '#b45309', fontWeight: 700 }}>★ {rev.rating}/5</span>
                      </div>
                      <p style={{ fontSize: '0.92rem' }}>{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Sticky Booking & SkillMart Payment Form */}
          <div className="card card-padded" style={{ position: 'sticky', top: 88 }}>
            <span className="muted" style={{ fontSize: '0.8rem' }}>Rincian Pembayaran SkillMart</span>
            <div className="price" style={{ fontSize: '1.6rem', marginBottom: 8 }}>{formatRp(totalPay)}</div>

            <div style={{ background: '#faf8f5', padding: 12, borderRadius: 10, border: '1px solid #e5e0d8', fontSize: '0.84rem', marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span>Harga Layanan Jasa:</span>
                <strong>{formatRp(basePrice)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, color: '#7a1c24' }}>
                <span>
                  Biaya Layanan SkillMart ({feeRate}%{hasFeeDiscount ? ' Diskon PRO' : ''}):
                </span>
                <strong>+{formatRp(platformFee)}</strong>
              </div>
              <hr style={{ border: 'none', borderTop: '1px dashed #d6d3cd', margin: '6px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem' }}>
                <strong>Total Bayar via SkillMart:</strong>
                <strong style={{ color: '#7a1c24' }}>{formatRp(totalPay)}</strong>
              </div>
            </div>

            {/* REVISI DOSEN NO. 1: Blokir penuh jika jasa milik sendiri ATAU akun berstatus Penyedia Jasa */}
            {isBlockedFromOrdering ? (
              <div className="alert alert-error" style={{ marginBottom: 0 }}>
                <strong>
                  🔒 {isOwnService ? 'Jasa Milik Anda Sendiri' : 'Akun Penyedia Jasa Tidak Dapat Memesan'}
                </strong>
                <p style={{ fontSize: '0.83rem', marginTop: 6, lineHeight: 1.5 }}>
                  Sesuai aturan platform SkillMart, penyedia jasa tidak dapat menggunakan atau memesan layanan jasanya sendiri. Silakan masuk menggunakan akun pelanggan lain (bukan pemilik jasa) untuk melakukan pemesanan.
                </p>
                <button
                  type="button"
                  disabled
                  className="btn"
                  style={{
                    width: '100%',
                    marginTop: 10,
                    background: '#e5e7eb',
                    color: '#6b7280',
                    cursor: 'not-allowed',
                    fontWeight: 700,
                  }}
                >
                  🚫 Tidak Dapat Memesan Jasa Sendiri
                </button>
              </div>
            ) : (
              <form onSubmit={handleOrderSubmit}>
                <div className="form-group">
                  <label className="form-label">Deskripsi kebutuhan</label>
                  <textarea
                    className="input"
                    rows={3}
                    required
                    placeholder="Jelaskan detail pekerjaan yang dibutuhkan..."
                    value={orderForm.requirementDescription}
                    onChange={(e) => setOrderForm({ ...orderForm, requirementDescription: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Jadwal yang diharapkan</label>
                  <input
                    type="date"
                    className="input"
                    required
                    value={orderForm.scheduledDate}
                    onChange={(e) => setOrderForm({ ...orderForm, scheduledDate: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Metode Pembayaran SkillMart</label>
                  <select
                    className="input"
                    value={orderForm.paymentMethod}
                    onChange={(e) => setOrderForm({ ...orderForm, paymentMethod: e.target.value })}
                  >
                    <option value="QRIS SkillMart">QRIS SkillMart (Scan Barcode)</option>
                    <option value="Virtual Account Bank">Virtual Account Bank (BCA/Mandiri/BRI)</option>
                    <option value="E-Wallet SkillPay">E-Wallet SkillPay (DANA/GoPay/OVO)</option>
                  </select>
                </div>

                {/* Menampilkan Barcode QRIS / Nomor Rekening Bank / Nomor E-Wallet sesuai pilihan */}
                <PaymentInfoBox method={orderForm.paymentMethod} amount={totalPay} />

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', marginBottom: 14, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={orderForm.payNow}
                    onChange={(e) => setOrderForm({ ...orderForm, payNow: e.target.checked })}
                  />
                  Saya sudah scan/transfer sekarang ke Escrow SkillMart
                </label>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: 12 }}>
                  {user ? `💳 Konfirmasi & Pesan (${formatRp(totalPay)})` : 'Masuk untuk Memesan'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="hero-banner">
        <div className="hero-inner">
          <div className="hero-kicker">TEMUKAN TALENTA DI SEKITARMU</div>
          <h1 className="hero-title">Jasa lokal untuk setiap kebutuhan.</h1>
          <p className="hero-sub">
            Transaksi aman melalui pembayaran resmi SkillMart (Escrow) dengan penyedia jasa terverifikasi dan akun PRO.
          </p>
          <form className="hero-search-bar" onSubmit={handleSearchSubmit}>
            <input
              className="hero-search-input"
              placeholder="🔍 Cari analisa pasar modal, desain poster, pembuatan website, servis laptop..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              Cari jasa
            </button>
          </form>
        </div>
      </div>

      <div className="container">
        {msg.text && (
          <div className={`alert ${msg.type === 'error' ? 'alert-error' : 'alert-success'}`} style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{msg.text}</span>
            <button onClick={() => setMsg({ type: '', text: '' })} style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}>✕</button>
          </div>
        )}

        <div className="mobile-chips">
          <button className={`chip ${selectedCat === '' ? 'active' : ''}`} onClick={() => handleFilterCategory('')}>
            Semua
          </button>
          {categories.map((c) => (
            <button key={c._id} className={`chip ${selectedCat === c._id ? 'active' : ''}`} onClick={() => handleFilterCategory(c._id)}>
              {c.name}
            </button>
          ))}
        </div>

        <div className="catalog-layout">
          <aside className="sidebar">
            <div className="sidebar-title">Kategori</div>
            <div className="cat-list">
              <button className={`cat-item ${selectedCat === '' ? 'active' : ''}`} onClick={() => handleFilterCategory('')}>
                <span>⊞</span> Semua Kategori
              </button>
              {categories.map((c) => (
                <button key={c._id} className={`cat-item ${selectedCat === c._id ? 'active' : ''}`} onClick={() => handleFilterCategory(c._id)}>
                  <span>✦</span> {c.name}
                </button>
              ))}
            </div>

            {user && (user.role === 'penyedia' || user.role === 'admin') && (
              <button className="btn btn-outline btn-sm" style={{ width: '100%', marginTop: 12 }} onClick={() => setShowCategoryModal(true)}>
                + Tambah Kategori
              </button>
            )}

            <hr style={{ border: 'none', borderTop: '1px solid #e5e0d8', margin: '18px 0' }} />

            <div className="sidebar-title">Rentang harga</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.88rem' }}>
              {[
                ['all', 'Semua Harga'],
                ['low', 'Di bawah Rp100.000'],
                ['mid', 'Rp100.000 – Rp500.000'],
                ['high', 'Di atas Rp500.000'],
              ].map(([val, label]) => (
                <label key={val} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="priceFilter"
                    checked={priceFilter === val}
                    onChange={() => setPriceFilter(val)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </aside>

          <main>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Jasa pilihan untukmu</h2>
                <p className="muted">{filteredServices.length} layanan jasa tersedia</p>
              </div>

              {user && (user.role === 'penyedia' || user.role === 'admin') && (
                <button className="btn btn-primary btn-sm" onClick={openAddService}>
                  + Tambah Jasa Baru
                </button>
              )}
            </div>

            {loading ? (
              <p className="muted">Memuat daftar layanan jasa...</p>
            ) : filteredServices.length === 0 ? (
              <div className="card card-padded" style={{ textAlign: 'center', padding: 40 }}>
                <p className="muted">Belum ada layanan jasa pada filter ini.</p>
              </div>
            ) : (
              <div className="services-grid">
                {filteredServices.map((svc) => {
                  const isOwn = checkIsOwnService(svc, user);
                  const isProviderRole = user?.role === 'penyedia';
                  const isOwnerOrAdmin = isOwn || user?.role === 'admin';
                  const isProviderPremium = Boolean(svc.provider?.isPremium);
                  const media = resolveServiceMedia(svc);

                  return (
                    <div className="card" key={svc._id} style={isProviderPremium ? { borderColor: '#f59e0b', borderWidth: 2 } : {}}>
                      <div>
                        <div className="card-img-wrap" onClick={() => openDetail(svc)}>
                          <img src={media.main} alt={svc.title} className="card-img" />
                          <span className="card-img-badge-left">{svc.category?.name || 'Umum'}</span>
                          {isProviderPremium ? (
                            <span className="badge card-img-badge-right" style={{ background: '#f59e0b', color: '#fff' }}>
                              ★ PRO
                            </span>
                          ) : (
                            <span className="badge badge-green card-img-badge-right">Tersedia</span>
                          )}
                        </div>

                        <div className="card-body">
                          <div>
                            <h3
                              style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 4, cursor: 'pointer' }}
                              onClick={() => openDetail(svc)}
                            >
                              {svc.title}
                            </h3>
                            <p className="muted" style={{ fontSize: '0.83rem', marginBottom: 10 }}>
                              oleh <strong>{svc.provider?.name || 'Penyedia Jasa'}</strong>
                              {isOwn && <span style={{ color: '#7a1c24', fontWeight: 700 }}> (Jasa Anda)</span>}
                            </p>
                          </div>

                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
                              <div>
                                <span className="muted" style={{ fontSize: '0.75rem', display: 'block' }}>Mulai dari</span>
                                <span className="price">{formatRp(svc.price)}</span>
                              </div>
                              <span className="muted" style={{ fontSize: '0.82rem', fontWeight: 600, color: '#b45309' }}>
                                ★ {svc.ratingAverage || '5.0'} ({svc.totalReviews || 0}) • {svc.estimatedDays}
                              </span>
                            </div>

                            <div style={{ display: 'flex', gap: 6 }}>
                              {isOwn || isProviderRole ? (
                                <button
                                  className="btn btn-outline btn-sm"
                                  style={{ flex: 1 }}
                                  onClick={() => openDetail(svc)}
                                >
                                  🔒 {isOwn ? 'Jasa Milik Anda' : 'Lihat Detail'}
                                </button>
                              ) : (
                                <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => openDetail(svc)}>
                                  Detail &amp; Pesan
                                </button>
                              )}
                              {isOwnerOrAdmin && (
                                <>
                                  <button className="btn btn-outline btn-sm" onClick={() => openEditService(svc)}>Edit</button>
                                  <button className="btn btn-danger btn-sm" onClick={() => handleDeleteService(svc._id)}>Hapus</button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Modal Tambah / Edit Jasa */}
      {showServiceModal && (
        <div className="modal-backdrop" onClick={() => setShowServiceModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: 14 }}>{editingService ? 'Edit Layanan Jasa' : 'Tambah Layanan Jasa Baru'}</h2>
            <form onSubmit={handleSaveService}>
              <div className="form-group">
                <label className="form-label">Kategori</label>
                <select className="input" required value={serviceForm.category} onChange={(e) => setServiceForm({ ...serviceForm, category: e.target.value })}>
                  <option value="">-- Pilih Kategori --</option>
                  {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Judul Jasa</label>
                <input className="input" required placeholder="Contoh: Menganalisa pasar modal" value={serviceForm.title} onChange={(e) => setServiceForm({ ...serviceForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Pilih Tema Gambar Sampul</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 8 }}>
                  {PRESET_IMAGES.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setServiceForm({ ...serviceForm, imageUrl: p.main })}
                      style={{
                        cursor: 'pointer',
                        border: serviceForm.imageUrl === p.main ? '3px solid #7a1c24' : '1px solid #e5e0d8',
                        borderRadius: 8,
                        overflow: 'hidden',
                        textAlign: 'center',
                      }}
                    >
                      <img src={p.main} alt={p.label} style={{ width: '100%', height: 48, objectFit: 'cover', display: 'block' }} />
                      <span style={{ fontSize: '0.68rem', display: 'block', padding: '2px 4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {p.label}
                      </span>
                    </div>
                  ))}
                </div>
                <input
                  className="input"
                  placeholder="Opsional: URL gambar custom"
                  value={serviceForm.imageUrl}
                  onChange={(e) => setServiceForm({ ...serviceForm, imageUrl: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Deskripsi Lengkap</label>
                <textarea className="input" rows={3} required value={serviceForm.description} onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Harga (Rp)</label>
                <input type="number" className="input" required min={0} value={serviceForm.price} onChange={(e) => setServiceForm({ ...serviceForm, price: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimasi Waktu Pengerjaan</label>
                <input className="input" required value={serviceForm.estimatedDays} onChange={(e) => setServiceForm({ ...serviceForm, estimatedDays: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowServiceModal(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Simpan Jasa</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Kategori */}
      {showCategoryModal && (
        <div className="modal-backdrop" onClick={() => setShowCategoryModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: 14 }}>Tambah Kategori Jasa</h2>
            <form onSubmit={handleSaveCategory}>
              <div className="form-group">
                <label className="form-label">Nama Kategori</label>
                <input className="input" required value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Deskripsi Singkat</label>
                <input className="input" value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowCategoryModal(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Simpan Kategori</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
