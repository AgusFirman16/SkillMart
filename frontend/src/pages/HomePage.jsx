import { useEffect, useState } from 'react';
import { api } from '../api/api';
import { resolveServiceMedia, getAvatarUrl } from '../utils/images';
import { FEATURED_SERVICES, TALENT_PORTRAITS } from '../data/featuredServices';

const HERO_BG_IMAGE = TALENT_PORTRAITS.heroBg;

const QUICK_SEARCHES = [
  { label: 'Buat website landing page untuk bisnis atau UMKM', query: 'web' },
  { label: 'Analisa teknikal & fundamental pasar modal', query: 'trading' },
  { label: 'Desain logo dan poster promosi acara kampus', query: 'desain' },
];

const TRENDING_SEARCHES = [
  { label: 'Editing video Reels dan TikTok dengan motion graphics', query: 'video' },
  { label: 'Servis laptop, upgrade SSD, dan optimasi PC', query: 'laptop' },
  { label: 'Foto produk UMKM dan dokumentasi wisuda', query: 'foto' },
];

const ESSENTIALS_DATA = [
  {
    id: 'product',
    title: 'Bangun produk Anda',
    searchQuery: 'web',
    chips: ['Pembuatan Web', 'Dashboard & API', 'Servis IT', 'Les Coding'],
    talents: [
      {
        name: 'Raka Pratama',
        rating: '5.0',
        reviews: '128',
        query: 'web',
        serviceId: 'showcase-web-landing',
        image: TALENT_PORTRAITS.raka,
      },
      {
        name: 'Bima Nugroho',
        rating: '4.8',
        reviews: '88',
        query: 'laptop',
        serviceId: 'showcase-laptop-service',
        image: TALENT_PORTRAITS.bima,
      },
      {
        name: 'Alya Rahma',
        rating: '4.8',
        reviews: '71',
        query: 'foto',
        serviceId: 'showcase-photo-product',
        image: TALENT_PORTRAITS.alya,
      },
    ],
  },
  {
    id: 'visuals',
    title: 'Ciptakan visual terbaik',
    searchQuery: 'desain',
    chips: ['Desain Grafis', 'Desain Brand', 'Video Reels', 'Kampanye Bisnis'],
    talents: [
      {
        name: 'Nabila Putri',
        rating: '4.9',
        reviews: '214',
        query: 'desain',
        serviceId: 'showcase-brand-logo',
        image: TALENT_PORTRAITS.nabila,
      },
      {
        name: 'Arif Hidayat',
        rating: '4.9',
        reviews: '142',
        query: 'video',
        serviceId: 'showcase-video-reels',
        image: TALENT_PORTRAITS.arif,
      },
      {
        name: 'Sinta Lestari',
        rating: '4.9',
        reviews: '163',
        query: 'marketing',
        serviceId: 'showcase-social-growth',
        image: TALENT_PORTRAITS.sinta,
      },
    ],
  },
  {
    id: 'growth',
    title: 'Kembangkan bisnis Anda',
    searchQuery: 'trading',
    chips: ['Analisa Pasar', 'Strategi Keuangan', 'Manajemen Brand', 'Konsultasi'],
    talents: [
      {
        name: 'Dimas Saputra',
        rating: '5.0',
        reviews: '95',
        query: 'trading',
        serviceId: 'showcase-trading-analysis',
        image: TALENT_PORTRAITS.dimas,
      },
      {
        name: 'Sinta Lestari',
        rating: '4.9',
        reviews: '163',
        query: 'marketing',
        serviceId: 'showcase-social-growth',
        image: TALENT_PORTRAITS.sinta,
      },
      {
        name: 'Raka Pratama',
        rating: '5.0',
        reviews: '64',
        query: 'dashboard',
        serviceId: 'showcase-dashboard-api',
        image: TALENT_PORTRAITS.raka,
      },
    ],
  },
];

const MASONRY_CATEGORIES = [
  {
    id: 'desain',
    label: 'Desain Grafis',
    query: 'desain',
    items: [
      { title: 'Edit Foto & Retouch', query: 'foto', height: 320, img: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=700&q=80' },
      { title: 'Desain Thumbnail', query: 'desain', height: 220, img: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=700&q=80' },
      { title: 'Vector Tracing', query: 'desain', height: 210, img: 'https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=700&q=80' },
      { title: 'Poster & Banner Acara', query: 'poster', height: 320, img: 'https://images.unsplash.com/photo-1572044162444-ad60f128bdea?auto=format&fit=crop&w=700&q=80' },
      { title: 'Desain Logo Brand', query: 'logo', height: 250, img: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=700&q=80' },
      { title: 'Desain Antarmuka Web', query: 'web', height: 280, img: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=700&q=80' },
      { title: 'Foto & Sampul Produk', query: 'foto', height: 310, img: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=700&q=80' },
      { title: 'Mentoring Desain', query: 'desain', height: 220, img: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=700&q=80' },
    ],
  },
  {
    id: 'web',
    label: 'Pemrograman & Web',
    query: 'web',
    items: [
      { title: 'Landing Page Bisnis', query: 'web', height: 320, img: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=700&q=80' },
      { title: 'Dashboard & Aplikasi Web', query: 'dashboard', height: 230, img: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=700&q=80' },
      { title: 'Perbaikan Bug & API', query: 'api', height: 240, img: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=700&q=80' },
      { title: 'UI/UX Prototype', query: 'web', height: 310, img: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=700&q=80' },
    ],
  },
  {
    id: 'trading',
    label: 'Analisa & Keuangan',
    query: 'trading',
    items: [
      { title: 'Analisa Pasar Modal', query: 'trading', height: 320, img: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=700&q=80' },
      { title: 'Riset Saham & Portofolio', query: 'saham', height: 240, img: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=700&q=80' },
      { title: 'Laporan Keuangan UMKM', query: 'bisnis', height: 250, img: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=700&q=80' },
      { title: 'Konsultasi Investasi', query: 'trading', height: 300, img: 'https://images.unsplash.com/photo-1642790106117-e829e14a795f?auto=format&fit=crop&w=700&q=80' },
    ],
  },
  {
    id: 'video',
    label: 'Video & Animasi',
    query: 'video',
    items: [
      { title: 'Editing Reels & TikTok', query: 'video', height: 330, img: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=700&q=80' },
      { title: 'Video Promosi Produk', query: 'video', height: 240, img: 'https://images.unsplash.com/photo-1536240478700-b869070f9279?auto=format&fit=crop&w=700&q=80' },
      { title: 'Motion Graphics', query: 'video', height: 230, img: 'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=700&q=80' },
      { title: 'Color Grading Sinematik', query: 'video', height: 310, img: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=700&q=80' },
    ],
  },
  {
    id: 'laptop',
    label: 'Servis Perangkat IT',
    query: 'laptop',
    items: [
      { title: 'Servis & Upgrade SSD', query: 'laptop', height: 300, img: 'https://images.unsplash.com/photo-1588702547919-26089e690ecc?auto=format&fit=crop&w=700&q=80' },
      { title: 'Instal Ulang Windows', query: 'laptop', height: 240, img: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=700&q=80' },
      { title: 'Setup Jaringan & WiFi', query: 'servis', height: 260, img: 'https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=700&q=80' },
      { title: 'Optimasi Performa PC', query: 'laptop', height: 290, img: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=700&q=80' },
    ],
  },
];

const FREELANCER_STORIES = [
  {
    name: 'Nabila Putri',
    role: 'Brand Designer • Palembang',
    quote: 'Identitas visual yang tajam membuat proyek Anda langsung dipercaya sejak pandangan pertama.',
    image: TALENT_PORTRAITS.nabila,
    serviceId: 'showcase-brand-logo',
  },
  {
    name: 'Raka Pratama',
    role: 'Fullstack Web Developer • Jakarta',
    quote: 'Fokus pada kecepatan, keamanan, dan kode bersih supaya bisnis Anda berjalan mulus tanpa kendala.',
    image: TALENT_PORTRAITS.raka,
    serviceId: 'showcase-web-landing',
  },
  {
    name: 'Dimas Saputra',
    role: 'Analis Pasar Modal & Strategi Risiko',
    quote: 'Setiap keputusan finansial butuh riset tajam, data rapi, dan perhitungan matang.',
    image: TALENT_PORTRAITS.dimas,
    serviceId: 'showcase-trading-analysis',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Apa itu SkillMart?',
    a: 'SkillMart adalah marketplace jasa yang menghubungkan pelanggan dengan penyedia jasa profesional di berbagai bidang seperti pembuatan website, desain grafis, analisa pasar modal, editing video, servis perangkat IT, fotografi, hingga les privat. Semua harga dan ulasan ditampilkan transparan sebelum Anda memesan.',
  },
  {
    q: 'Bagaimana cara memesan layanan jasa di SkillMart?',
    a: 'Pilih layanan dari katalog, baca deskripsi dan portofolio penyedia, lalu isi deskripsi kebutuhan beserta jadwal pengerjaan. Setelah pembayaran dikirim ke rekening Escrow resmi SkillMart, penyedia akan memproses pesanan Anda hingga selesai.',
  },
  {
    q: 'Bagaimana sistem pembayaran dan perlindungan Escrow bekerja?',
    a: 'Pembayaran dapat dilakukan melalui QRIS SkillMart, Virtual Account Bank (BCA, Mandiri, BRI), maupun E-Wallet SkillPay. Dana ditahan aman di Escrow SkillMart selama pengerjaan dan baru diteruskan kepada penyedia setelah status pesanan selesai.',
  },
  {
    q: 'Apa keuntungan akun SkillMart PRO / Member VIP?',
    a: 'Pengguna Seller PRO (penyedia jasa) mendapatkan prioritas tampilan paling atas di katalog beserta lencana PRO dan potongan komisi platform dari 10% menjadi 5%. Pelanggan Member VIP juga mendapatkan diskon biaya layanan 50% di setiap pesanan.',
  },
  {
    q: 'Apakah penyedia jasa dapat memesan layanan miliknya sendiri?',
    a: 'Tidak. Untuk menjaga integritas transaksi dan rating ulasan, akun penyedia jasa tidak diperbolehkan memesan layanan miliknya sendiri. Ulasan bintang hanya dapat diberikan oleh pelanggan setelah pembayaran lunas dan pekerjaan selesai.',
  },
];

export default function HomePage({
  user,
  categories = [],
  onNavigateCatalog,
  onNavigateLogin,
  onNavigateProfile,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [heroTab, setHeroTab] = useState('quick');
  const [activeEssentialIdx, setActiveEssentialIdx] = useState(1);
  const [activeChip, setActiveChip] = useState(ESSENTIALS_DATA[1].chips[0]);
  const [activeMasonryId, setActiveMasonryId] = useState(MASONRY_CATEGORIES[0].id);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [services, setServices] = useState([]);

  useEffect(() => {
    api.getServices().then(setServices).catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    onNavigateCatalog({ search: searchQuery });
  };

  const handleSelectEssential = (idx) => {
    setActiveEssentialIdx(idx);
    setActiveChip(ESSENTIALS_DATA[idx].chips[0]);
  };

  const formatRp = (val) => `Rp${Number(val || 0).toLocaleString('id-ID')}`;

  const activeMasonry =
    MASONRY_CATEGORIES.find((c) => c.id === activeMasonryId) || MASONRY_CATEGORIES[0];

  const heroSuggestions = heroTab === 'quick' ? QUICK_SEARCHES : TRENDING_SEARCHES;

  const findCategoryByKeyword = (keyword) =>
    categories.find((c) => c.name.toLowerCase().includes(keyword.toLowerCase()));

  // Gabungkan layanan asli dari API + layanan unggulan SkillMart agar katalog langsung penuh
  const mergedServices = [...services, ...FEATURED_SERVICES];

  return (
    <div>
      {/* 1. DARK PURPLE CINEMATIC HERO + 2. BUSINESS ESSENTIALS */}
      <div className="fv-dark-stage">
        <img src={HERO_BG_IMAGE} alt="" className="fv-hero-bg-photo" aria-hidden="true" />

        <section className="fv-hero-inner">
          <h1 className="fv-hero-headline">
            Temukan talenta yang fokus pada hasil terbaik
          </h1>

          <div className="fv-glass-panel">
            <form className="fv-pill-search" onSubmit={handleSearch}>
              <input
                type="text"
                className="fv-pill-search-input"
                placeholder="Layanan apa yang ingin kamu selesaikan?"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="fv-pill-search-btn" aria-label="Cari layanan">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>
            </form>

            <div className="fv-hero-tabs">
              <button
                type="button"
                className={`fv-hero-tab ${heroTab === 'quick' ? 'active' : ''}`}
                onClick={() => setHeroTab('quick')}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <span>Pencarian cepat</span>
              </button>
              <button
                type="button"
                className={`fv-hero-tab ${heroTab === 'trending' ? 'active' : ''}`}
                onClick={() => setHeroTab('trending')}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                  <polyline points="17 6 23 6 23 12" />
                </svg>
                <span>Pencarian populer</span>
              </button>
            </div>

            <div className="fv-suggestion-list">
              {heroSuggestions.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className="fv-suggestion-row"
                  onClick={() => onNavigateCatalog({ search: item.query })}
                >
                  <span>{item.label}</span>
                  <span className="fv-suggestion-arrow">↗</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="fv-trusted-bar">
          <span className="fv-trusted-label">Dipercaya oleh:</span>
          <div className="fv-trusted-logos">
            <span>Universitas MDP</span>
            <span>Komunitas Palembang</span>
            <span>Kreator Digital</span>
            <span>UMKM Lokal</span>
            <span>Komunitas Kreatif</span>
          </div>
        </div>

        {/* Business Essentials 3-Panel Interactive Accordion (GTA 6 Character Cast) */}
        <section id="business-essentials" className="fv-essentials-wrap">
          <div className={`fv-essentials-grid active-${activeEssentialIdx}`}>
            {ESSENTIALS_DATA.map((panel, idx) => {
              const isExpanded = idx === activeEssentialIdx;
              return (
                <div
                  key={panel.id}
                  className={`fv-essential-card ${isExpanded ? 'expanded' : ''}`}
                  onClick={() => {
                    if (!isExpanded) handleSelectEssential(idx);
                  }}
                >
                  <h2 className="fv-essential-title">{panel.title}</h2>

                  {!isExpanded ? (
                    <button
                      type="button"
                      className="fv-essential-link"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectEssential(idx);
                      }}
                    >
                      Lihat talenta <span aria-hidden="true">→</span>
                    </button>
                  ) : (
                    <>
                      <div className="fv-essential-pills">
                        {panel.chips.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            className={`fv-essential-pill ${activeChip === chip ? 'active' : ''}`}
                            onClick={() => setActiveChip(chip)}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>

                      <div className="fv-talent-grid">
                        {panel.talents.map((talent) => (
                          <div
                            key={talent.name}
                            className="fv-talent-card"
                            onClick={() =>
                              onNavigateCatalog({
                                serviceId: talent.serviceId,
                                search: talent.serviceId ? '' : talent.query,
                              })
                            }
                          >
                            <img src={talent.image} alt={talent.name} />
                            <div className="fv-talent-overlay">
                              <span className="fv-talent-name">{talent.name} →</span>
                              <span className="fv-talent-rating">
                                ★ {talent.rating} ({talent.reviews})
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="fv-essential-footer">
                        <button
                          type="button"
                          className="fv-essential-link"
                          onClick={() => onNavigateCatalog({ search: panel.searchQuery })}
                        >
                          Lihat lebih banyak talenta <span aria-hidden="true">→</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 3. LAYANAN JASA UNGGULAN (12 Total Services Preview Grid) */}
      <section className="fv-section fv-section--tight">
        <div className="fv-section-header">
          <div>
            <h2 className="fv-h2">Layanan jasa unggulan</h2>
            <p className="muted" style={{ marginTop: 4 }}>
              Pilihan layanan terpopuler siap dipesan melalui Escrow SkillMart
            </p>
          </div>
          <button
            type="button"
            className="fv-text-link"
            onClick={() => onNavigateCatalog({})}
          >
            Lihat semua {mergedServices.length} layanan
          </button>
        </div>

        <div className="services-grid">
          {mergedServices.slice(0, 8).map((svc) => {
            const media = resolveServiceMedia(svc);
            const isPro = Boolean(svc.provider?.isPremium);
            return (
              <article className="fv-gig-card" key={svc._id}>
                <div
                  className="fv-gig-thumb-wrap"
                  onClick={() => onNavigateCatalog({ serviceId: svc._id })}
                >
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
                    </span>
                  </div>
                  <span className={`fv-gig-level ${isPro ? 'fv-gig-level--pro' : ''}`}>
                    {isPro ? 'Seller PRO' : 'Terverifikasi'}
                  </span>
                </div>

                <h3
                  className="fv-gig-title"
                  onClick={() => onNavigateCatalog({ serviceId: svc._id })}
                >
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
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4. ALL CATEGORIES MASONRY SHOWCASE */}
      <section id="all-categories" className="fv-section">
        <div className="fv-cat-tabs-bar" role="tablist" aria-label="Kategori layanan">
          {MASONRY_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activeMasonryId === cat.id}
              className={`fv-cat-pill-tab ${activeMasonryId === cat.id ? 'active' : ''}`}
              onClick={() => setActiveMasonryId(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="fv-masonry-grid">
          {activeMasonry.items.map((item) => {
            const matchedCat = findCategoryByKeyword(item.query);
            return (
              <div
                key={`${activeMasonry.id}-${item.title}`}
                className="fv-masonry-card"
                onClick={() =>
                  onNavigateCatalog({
                    category: matchedCat?._id || '',
                    search: matchedCat ? '' : item.query,
                  })
                }
              >
                <div className="fv-masonry-img-wrap">
                  <img
                    src={item.img}
                    alt={item.title}
                    style={{ height: item.height }}
                  />
                </div>
                <span className="fv-masonry-label">{item.title}</span>
              </div>
            );
          })}
        </div>

        <div className="fv-center-cta">
          <button
            type="button"
            className="btn btn-dark"
            style={{ padding: '13px 28px', fontSize: '0.96rem' }}
            onClick={() => onNavigateCatalog({ search: activeMasonry.query })}
          >
            Jelajahi kategori
          </button>
        </div>
      </section>

      {/* 5. FREELANCER STORIES (GTA 6 Cast) */}
      <section id="freelancer-stories" className="fv-section fv-section--tight">
        <h2 className="fv-editorial-h2">Pilih orangnya, bukan sekadar profil</h2>
        <p className="fv-editorial-sub">
          Kenali talenta di balik setiap karya. Pahami keahlian, sudut pandang, dan cara kerja mereka.
        </p>

        <div className="fv-stories-grid">
          {FREELANCER_STORIES.map((story) => (
            <article
              key={story.name}
              className="fv-story-card"
              onClick={() => onNavigateCatalog({ serviceId: story.serviceId })}
            >
              <img src={story.image} alt={story.name} />
              <div className="fv-story-overlay">
                <div className="fv-story-name">{story.name}</div>
                <div className="fv-story-role">{story.role}</div>
                <p style={{ fontSize: '0.86rem', color: 'rgba(243,232,255,0.88)', marginTop: 8, lineHeight: 1.45 }}>
                  “{story.quote}”
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 6. ROYAL PURPLE PRO HIGHLIGHT BANNER */}
      <section id="pro-experts" className="fv-section">
        <div className="fv-espresso-banner">
          <div>
            <h2>
              Kembangkan proyek Anda bersama talenta PRO SkillMart
            </h2>
            <p>
              Mulai dari pembuatan website, analisa pasar modal, hingga identitas visual—temukan penyedia jasa terverifikasi dengan diskon biaya layanan hingga 50%.
            </p>
            <button
              type="button"
              className="fv-white-btn"
              onClick={user ? onNavigateProfile : onNavigateLogin}
            >
              {user ? 'Lihat paket PRO' : 'Temukan Talenta PRO'}
            </button>
          </div>

          <div className="fv-espresso-card-wrap">
            <div className="fv-espresso-portrait">
              <img
                src={TALENT_PORTRAITS.kirana}
                alt="Kirana Dewi — Spesialis Otomasi & Web PRO"
              />
              <div className="fv-espresso-portrait-caption">
                <strong>Kirana Dewi <span style={{ fontWeight: 500, fontSize: '0.82rem' }}>★ 5.0</span></strong>
                <span>Spesialis Otomasi &amp; Web PRO</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQs ACCORDION */}
      <section id="faq" className="fv-section">
        <div className="fv-faq-grid">
          <h2 className="fv-faq-title">FAQ</h2>

          <div className="fv-faq-list">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div className="fv-faq-item" key={item.q}>
                  <button
                    type="button"
                    className="fv-faq-q"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{
                        flexShrink: 0,
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s ease',
                      }}
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>
                  {isOpen && <div className="fv-faq-a">{item.a}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
