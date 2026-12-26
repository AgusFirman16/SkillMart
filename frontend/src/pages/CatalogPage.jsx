import { useEffect, useState } from 'react';
import { api } from '../api/api';
import {
  PRESET_IMAGES,
  resolveServiceMedia,
  saveCustomServiceImage,
  getAvatarUrl,
} from '../utils/images';
import { FEATURED_SERVICES, SHOWCASE_REVIEWS } from '../data/featuredServices';
import PaymentInfoBox from '../components/PaymentInfoBox';

function checkIsOwnService(svc, currentUser) {
  if (!currentUser || !svc || svc.isShowcase) return false;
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

export default function CatalogPage({
  user,
  initialFilter = {},
  onRequireLogin,
  onOrderSuccess,
  onCategoriesUpdated,
}) {
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [selectedCat, setSelectedCat] = useState(initialFilter.category || '');
  const [search, setSearch] = useState(initialFilter.search || '');
  const [priceFilter, setPriceFilter] = useState('all');
  const [minRating, setMinRating] = useState(0);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const [detailService, setDetailService] = useState(null);
  const [serviceReviews, setServiceReviews] = useState([]);
  const [orderForm, setOrderForm] = useState({
    requirementDescription: '',
    scheduledDate: '',
    paymentMethod: 'QRIS SkillMart',
    payNow: true,
  });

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

  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', description: '' });

  const mergeWithShowcase = (liveSvcs = [], catId = '', query = '') => {
    const q = query.trim().toLowerCase();
    const showcaseFiltered = FEATURED_SERVICES.filter((svc) => {
      if (catId && svc.category?._id !== catId) return false;
      if (q) {
        const hay = `${svc.title} ${svc.description} ${svc.category?.name || ''} ${svc.provider?.name || ''}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
    return [...liveSvcs, ...showcaseFiltered];
  };

  const loadData = async (catId = selectedCat, query = search, targetServiceId = '') => {
    setLoading(true);
    try {
      const isShowcaseCat = String(catId).startsWith('cat-');
      const [cats, liveSvcs] = await Promise.all([
        api.getCategories(),
        api.getServices({ category: isShowcaseCat ? '' : catId, search: query }),
      ]);
      setCategories(cats);
      if (onCategoriesUpdated) onCategoriesUpdated(cats);

      const merged = isShowcaseCat
        ? mergeWithShowcase([], catId, query)
        : mergeWithShowcase(liveSvcs, catId, query);
      setServices(merged);

      if (targetServiceId) {
        const foundShowcase = FEATURED_SERVICES.find((s) => s._id === targetServiceId);
        const foundLive = liveSvcs.find((s) => s._id === targetServiceId);
        if (foundShowcase) {
          openDetail(foundShowcase);
        } else if (foundLive) {
          openDetail(foundLive);
        } else {
          const single = await api.getServiceById(targetServiceId).catch(() => null);
          if (single) openDetail(single);
        }
      }
    } catch (err) {
      setServices(mergeWithShowcase([], catId, query));
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const nextCat = initialFilter.category || '';
    const nextSearch = initialFilter.search || '';
    setSelectedCat(nextCat);
    setSearch(nextSearch);
    setDetailService(null);
    loadData(nextCat, nextSearch, initialFilter.serviceId || '');
  }, [initialFilter.category, initialFilter.search, initialFilter.serviceId, initialFilter.ts]);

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

  const handleResetFilters = () => {
    setSelectedCat('');
    setSearch('');
    setPriceFilter('all');
    setMinRating(0);
    loadData('', '');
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
    if (svc.isShowcase) {
      setServiceReviews(SHOWCASE_REVIEWS);
      return;
    }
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
    if (detailService?.isShowcase) {
      setMsg({
        type: 'success',
        text: `Permintaan contoh untuk "${detailService.title}" tercatat di demo frontend. Untuk transaksi Escrow nyata ke server, pilih layanan yang terhubung ke database backend.`,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!user) {
      onRequireLogin();
      return;
    }

    const isOwn = checkIsOwnService(detailService, user);
    const isProviderRole = user?.role === 'penyedia';

    if (isOwn || isProviderRole) {
      setMsg({
        type: 'error',
        text: 'Penyedia jasa tidak dapat memesan layanan jasanya sendiri. Gunakan akun Pelanggan lain.',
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
      setMsg({ type: 'success', text: 'Pesanan dan pembayaran via SkillMart berhasil dibuat.' });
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
    if (minRating > 0 && Number(s.ratingAverage || 5) < minRating) return false;
    return true;
  });

  const allCategoryOptions = [
    ...categories,
    ...FEATURED_SERVICES.map((s) => s.category).filter(
      (cat, idx, arr) =>
        arr.findIndex((x) => x._id === cat._id) === idx &&
        !categories.some((db) => db.name.toLowerCase() === cat.name.toLowerCase())
    ),
  ];

  const activeCategoryName = allCategoryOptions.find((c) => c._id === selectedCat)?.name || '';

  // ==========================================================
  // GIG DETAIL VIEW
  // ==========================================================
  if (detailService) {
    const media = resolveServiceMedia(detailService);
    const isOwnService = checkIsOwnService(detailService, user);
    const isProviderRole = user?.role === 'penyedia' && !detailService.isShowcase;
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

        <nav className="fv-breadcrumb">
          <button type="button" onClick={() => setDetailService(null)}>
            Katalog Jasa
          </button>
          <span>/</span>
          <span>{detailService.category?.name || 'Layanan'}</span>
          <span>/</span>
          <span style={{ color: 'var(--fv-text-strong)' }}>{detailService.title}</span>
        </nav>

        <div className="detail-grid">
          <div>
            <h1 style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--fv-text-strong)', lineHeight: 1.3 }}>
              {detailService.title}
            </h1>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginTop: 16 }}>
              <img
                src={getAvatarUrl(detailService.provider?.name, detailService.provider?.avatar)}
                alt={detailService.provider?.name}
                style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top center', border: '2px solid var(--fv-accent-bright)' }}
              />
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '1rem', color: 'var(--fv-text-strong)' }}>
                    {detailService.provider?.name || 'Penyedia Jasa SkillMart'}
                  </strong>
                  {isProviderPremium && <span className="badge badge-pro">Seller PRO</span>}
                  <span className="badge badge-maroon">{detailService.category?.name || 'Layanan'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', marginTop: 3 }}>
                  <span style={{ color: 'var(--fv-gold)', fontWeight: 700 }}>★</span>
                  <strong style={{ color: 'var(--fv-text-strong)' }}>{detailService.ratingAverage || '5.0'}</strong>
                  <span className="muted">({detailService.totalReviews || serviceReviews.length} ulasan)</span>
                  <span className="muted">|</span>
                  <span className="muted">Estimasi {detailService.estimatedDays}</span>
                </div>
              </div>
            </div>

            <div className="detail-gallery-grid">
              <img src={media.main} alt={detailService.title} className="detail-main-img" />
              <div className="detail-side-imgs">
                <img src={media.gallery[0]} alt="Pratinjau 1" className="detail-side-img" />
                <img src={media.gallery[1]} alt="Pratinjau 2" className="detail-side-img" />
              </div>
            </div>

            <section style={{ marginBottom: 36 }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--fv-text-strong)', marginBottom: 12 }}>
                Tentang layanan ini
              </h2>
              <p style={{ color: 'var(--fv-text)', lineHeight: 1.7, maxWidth: '72ch' }}>
                {detailService.description}
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: 16,
                  marginTop: 22,
                  paddingTop: 18,
                  borderTop: '1px solid var(--fv-border)',
                  fontSize: '0.9rem',
                }}
              >
                <div>
                  <span className="muted" style={{ display: 'block', fontSize: '0.8rem' }}>Estimasi pengerjaan</span>
                  <strong style={{ color: 'var(--fv-text-strong)' }}>{detailService.estimatedDays}</strong>
                </div>
                <div>
                  <span className="muted" style={{ display: 'block', fontSize: '0.8rem' }}>Sistem pembayaran</span>
                  <strong style={{ color: 'var(--fv-text-strong)' }}>Escrow SkillMart</strong>
                </div>
                <div>
                  <span className="muted" style={{ display: 'block', fontSize: '0.8rem' }}>Status layanan</span>
                  <strong style={{ color: 'var(--fv-success)' }}>Tersedia</strong>
                </div>
              </div>
            </section>

            <section style={{ marginBottom: 36, paddingTop: 28, borderTop: '1px solid var(--fv-border)' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--fv-text-strong)', marginBottom: 16 }}>
                Kenali penyedia jasa
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                <img
                  src={getAvatarUrl(detailService.provider?.name, detailService.provider?.avatar)}
                  alt={detailService.provider?.name}
                  style={{ width: 76, height: 76, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top center', border: '2px solid var(--fv-accent)' }}
                />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: '1.1rem', color: 'var(--fv-text-strong)' }}>
                      {detailService.provider?.name || 'Penyedia Jasa SkillMart'}
                    </strong>
                    {isProviderPremium && <span className="badge badge-pro">PRO</span>}
                  </div>
                  <p className="muted" style={{ marginTop: 2 }}>
                    {detailService.provider?.bio || 'Spesialis dan praktisi berpengalaman'}
                  </p>
                  <div style={{ fontSize: '0.85rem', color: 'var(--fv-muted)', marginTop: 6 }}>
                    Kontak: {detailService.provider?.contact || '-'} | Email: {detailService.provider?.email || '-'}
                  </div>
                </div>
              </div>

              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--fv-text-strong)', marginBottom: 8 }}>
                Portofolio pilihan
              </h3>
              <div className="portfolio-grid">
                {media.gallery.map((gUrl, idx) => (
                  <img key={idx} src={gUrl} alt={`Portofolio ${idx + 1}`} className="portfolio-img" />
                ))}
              </div>
            </section>

            <section style={{ paddingTop: 28, borderTop: '1px solid var(--fv-border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--fv-text-strong)' }}>
                  Ulasan pelanggan ({serviceReviews.length})
                </h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '1.05rem', fontWeight: 700, color: 'var(--fv-text-strong)' }}>
                  <span style={{ color: 'var(--fv-gold)' }}>★</span>
                  <span>{detailService.ratingAverage || '5.0'}</span>
                </div>
              </div>

              {serviceReviews.length === 0 ? (
                <div className="card card-padded" style={{ textAlign: 'center' }}>
                  <p className="muted">Belum ada ulasan untuk layanan ini.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {serviceReviews.map((rev) => (
                    <div
                      key={rev._id}
                      style={{
                        borderBottom: '1px solid var(--fv-border)',
                        paddingBottom: 16,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img
                            src={getAvatarUrl(rev.customer?.name, rev.customer?.avatar)}
                            alt=""
                            style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top center' }}
                          />
                          <strong style={{ color: 'var(--fv-text-strong)' }}>{rev.customer?.name || 'Pelanggan'}</strong>
                        </div>
                        <span style={{ fontWeight: 700, color: 'var(--fv-text-strong)', fontSize: '0.9rem' }}>
                          <span style={{ color: 'var(--fv-gold)' }}>★</span> {rev.rating}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.94rem', color: 'var(--fv-text)', lineHeight: 1.6 }}>
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="fv-package-box">
            <div className="fv-package-tab">
              <span>Paket Layanan</span>
              <span style={{ fontSize: '1.15rem', fontWeight: 700 }}>{formatRp(totalPay)}</span>
            </div>

            <div className="fv-package-body">
              <div
                style={{
                  background: 'var(--fv-surface)',
                  padding: 12,
                  borderRadius: 8,
                  border: '1px solid var(--fv-border)',
                  fontSize: '0.86rem',
                  marginBottom: 18,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span className="muted">Harga jasa</span>
                  <strong style={{ color: 'var(--fv-text-strong)' }}>{formatRp(basePrice)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span className="muted">
                    Biaya layanan ({feeRate}%{hasFeeDiscount ? ' Diskon PRO' : ''})
                  </span>
                  <strong style={{ color: 'var(--fv-accent-bright)' }}>+{formatRp(platformFee)}</strong>
                </div>
                <div
                  style={{
                    borderTop: '1px solid var(--fv-border)',
                    marginTop: 8,
                    paddingTop: 8,
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.94rem',
                  }}
                >
                  <strong style={{ color: 'var(--fv-text-strong)' }}>Total bayar</strong>
                  <strong style={{ color: 'var(--fv-text-strong)' }}>{formatRp(totalPay)}</strong>
                </div>
              </div>

              {isBlockedFromOrdering ? (
                <div className="alert alert-error" style={{ marginBottom: 0 }}>
                  <strong>
                    {isOwnService ? 'Layanan milik Anda sendiri' : 'Akun penyedia jasa tidak dapat memesan'}
                  </strong>
                  <p style={{ fontSize: '0.84rem', marginTop: 6, lineHeight: 1.5 }}>
                    Penyedia jasa tidak dapat memesan layanan jasanya sendiri. Gunakan akun pelanggan lain untuk melakukan pemesanan.
                  </p>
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
                    <label className="form-label">Metode pembayaran SkillMart</label>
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

                  <PaymentInfoBox method={orderForm.paymentMethod} amount={totalPay} />

                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', marginBottom: 16, cursor: 'pointer', color: 'var(--fv-text)' }}>
                    <input
                      type="checkbox"
                      checked={orderForm.payNow}
                      onChange={(e) => setOrderForm({ ...orderForm, payNow: e.target.checked })}
                    />
                    Saya sudah scan/transfer ke Escrow SkillMart
                  </label>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: 12, fontSize: '0.96rem' }}>
                    {user || detailService.isShowcase ? `Lanjutkan & Pesan (${formatRp(totalPay)})` : 'Masuk untuk memesan'}
                  </button>
                </form>
              )}
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // ==========================================================
  // CATALOG GRID VIEW
  // ==========================================================
  return (
    <div className="container">
      {msg.text && (
        <div
          className={`alert ${msg.type === 'error' ? 'alert-error' : 'alert-success'}`}
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <span>{msg.text}</span>
          <button
            type="button"
            onClick={() => setMsg({ type: '', text: '' })}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, color: 'inherit' }}
          >
            ✕
          </button>
        </div>
      )}

      <div className="fv-catalog-head">
        <h1 className="fv-catalog-title">
          {search
            ? `Hasil pencarian untuk "${search}"`
            : activeCategoryName || 'Jelajahi layanan jasa'}
        </h1>
        <p className="muted">
          Temukan penyedia jasa tepercaya dengan perlindungan pembayaran Escrow SkillMart.
        </p>
      </div>

      <div className="fv-filter-bar">
        <div className="fv-filter-pills">
          <select
            className="fv-filter-select"
            value={selectedCat}
            onChange={(e) => handleFilterCategory(e.target.value)}
            aria-label="Filter kategori"
          >
            <option value="">Semua kategori</option>
            {allCategoryOptions.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>

          <select
            className="fv-filter-select"
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value)}
            aria-label="Filter anggaran"
          >
            <option value="all">Anggaran: Semua</option>
            <option value="low">Di bawah Rp100.000</option>
            <option value="mid">Rp100.000 – Rp500.000</option>
            <option value="high">Di atas Rp500.000</option>
          </select>

          <select
            className="fv-filter-select"
            value={minRating}
            onChange={(e) => setMinRating(Number(e.target.value))}
            aria-label="Filter rating"
          >
            <option value={0}>Rating: Semua</option>
            <option value={4.5}>Rating 4.5 ke atas</option>
            <option value={4}>Rating 4.0 ke atas</option>
          </select>

          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: 6 }}>
            <input
              type="text"
              className="input"
              style={{ height: 40, width: 220 }}
              placeholder="Kata kunci..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm" style={{ height: 40 }}>
              Cari
            </button>
          </form>

          {(selectedCat || search || priceFilter !== 'all' || minRating > 0) && (
            <button type="button" className="fv-filter-clear" onClick={handleResetFilters}>
              Reset filter
            </button>
          )}
        </div>

        {user && (user.role === 'penyedia' || user.role === 'admin') && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setShowCategoryModal(true)}
            >
              + Tambah kategori
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={openAddService}
            >
              + Tambah jasa baru
            </button>
          </div>
        )}
      </div>

      <div className="fv-results-meta">
        {loading ? 'Memuat layanan...' : `${filteredServices.length} layanan tersedia`}
      </div>

      {loading ? (
        <div className="services-grid">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="card" style={{ height: 290 }} />
          ))}
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="card card-padded" style={{ textAlign: 'center', padding: 56 }}>
          <h3 style={{ fontSize: '1.15rem', color: 'var(--fv-text-strong)', marginBottom: 6 }}>
            Tidak ada layanan yang cocok
          </h3>
          <p className="muted" style={{ marginBottom: 18 }}>
            Coba ubah kata kunci pencarian atau reset filter kategori dan harga.
          </p>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleResetFilters}>
            Tampilkan semua layanan
          </button>
        </div>
      ) : (
        <div className="services-grid">
          {filteredServices.map((svc) => {
            const isOwn = checkIsOwnService(svc, user);
            const isOwnerOrAdmin = !svc.isShowcase && (isOwn || user?.role === 'admin');
            const isPro = Boolean(svc.provider?.isPremium);
            const media = resolveServiceMedia(svc);

            return (
              <article className="fv-gig-card" key={svc._id}>
                <div className="fv-gig-thumb-wrap" onClick={() => openDetail(svc)}>
                  <img src={media.main} alt={svc.title} className="fv-gig-thumb" />
                  <span className="fv-gig-badge-top">{svc.category?.name || 'Umum'}</span>
                  {isPro && <span className="fv-gig-badge-pro">PRO</span>}
                </div>

                <div className="fv-gig-seller-row">
                  <div className="fv-gig-seller">
                    <img
                      src={getAvatarUrl(svc.provider?.name, svc.provider?.avatar)}
                      alt={svc.provider?.name || 'Penyedia'}
                      className="fv-gig-seller-avatar"
                    />
                    <span className="fv-gig-seller-name">
                      {svc.provider?.name || 'Penyedia Jasa'}
                      {isOwn && <span style={{ color: 'var(--fv-accent-bright)', fontWeight: 600 }}> (Anda)</span>}
                    </span>
                  </div>
                  <span className={`fv-gig-level ${isPro ? 'fv-gig-level--pro' : ''}`}>
                    {isPro ? 'Seller PRO' : 'Terverifikasi'}
                  </span>
                </div>

                <h3 className="fv-gig-title" onClick={() => openDetail(svc)}>
                  {svc.title}
                </h3>

                <div className="fv-gig-rating">
                  <span className="fv-star-gold">★</span>
                  <span className="fv-star">{svc.ratingAverage || '5.0'}</span>
                  <span className="fv-gig-rating-count">({svc.totalReviews || 0})</span>
                  <span className="fv-gig-rating-count" style={{ marginLeft: 'auto', fontSize: '0.78rem' }}>
                    {svc.estimatedDays}
                  </span>
                </div>

                <div className="fv-gig-footer">
                  <div className="fv-gig-price-wrap">
                    <span className="fv-gig-price-label">Mulai dari</span>
                    <span className="fv-gig-price">{formatRp(svc.price)}</span>
                  </div>

                  {isOwnerOrAdmin && (
                    <div className="fv-gig-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                        onClick={() => openEditService(svc)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                        onClick={() => handleDeleteService(svc._id)}
                      >
                        Hapus
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Jasa */}
      {showServiceModal && (
        <div className="modal-backdrop" onClick={() => setShowServiceModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--fv-text-strong)', marginBottom: 16 }}>
              {editingService ? 'Edit layanan jasa' : 'Tambah layanan jasa baru'}
            </h2>
            <form onSubmit={handleSaveService}>
              <div className="form-group">
                <label className="form-label">Kategori</label>
                <select
                  className="input"
                  required
                  value={serviceForm.category}
                  onChange={(e) => setServiceForm({ ...serviceForm, category: e.target.value })}
                >
                  <option value="">-- Pilih kategori --</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Judul jasa</label>
                <input
                  className="input"
                  required
                  placeholder="Contoh: Saya akan membuat landing page responsif"
                  value={serviceForm.title}
                  onChange={(e) => setServiceForm({ ...serviceForm, title: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Pilih tema gambar sampul</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 8 }}>
                  {PRESET_IMAGES.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setServiceForm({ ...serviceForm, imageUrl: p.main })}
                      style={{
                        cursor: 'pointer',
                        border: serviceForm.imageUrl === p.main ? '2px solid var(--fv-accent-bright)' : '1px solid var(--fv-border)',
                        borderRadius: 6,
                        overflow: 'hidden',
                        textAlign: 'center',
                      }}
                    >
                      <img src={p.main} alt={p.label} style={{ width: '100%', height: 48, objectFit: 'cover', display: 'block' }} />
                      <span style={{ fontSize: '0.68rem', display: 'block', padding: '2px 4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--fv-text)' }}>
                        {p.label}
                      </span>
                    </div>
                  ))}
                </div>
                <input
                  className="input"
                  placeholder="Opsional: URL gambar kustom"
                  value={serviceForm.imageUrl}
                  onChange={(e) => setServiceForm({ ...serviceForm, imageUrl: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Deskripsi lengkap</label>
                <textarea
                  className="input"
                  rows={3}
                  required
                  value={serviceForm.description}
                  onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Harga (Rp)</label>
                <input
                  type="number"
                  className="input"
                  required
                  min={0}
                  value={serviceForm.price}
                  onChange={(e) => setServiceForm({ ...serviceForm, price: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Estimasi waktu pengerjaan</label>
                <input
                  className="input"
                  required
                  value={serviceForm.estimatedDays}
                  onChange={(e) => setServiceForm({ ...serviceForm, estimatedDays: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowServiceModal(false)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Simpan jasa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Kategori */}
      {showCategoryModal && (
        <div className="modal-backdrop" onClick={() => setShowCategoryModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--fv-text-strong)', marginBottom: 16 }}>
              Tambah kategori jasa
            </h2>
            <form onSubmit={handleSaveCategory}>
              <div className="form-group">
                <label className="form-label">Nama kategori</label>
                <input
                  className="input"
                  required
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Deskripsi singkat</label>
                <input
                  className="input"
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowCategoryModal(false)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Simpan kategori
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
