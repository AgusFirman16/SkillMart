import { useEffect, useState } from 'react';
import { api } from '../api/api';
import {
  PRESET_IMAGES,
  LOGIN_HERO_IMAGE,
  resolveServiceMedia,
  getAvatarUrl,
} from '../utils/images';

export default function HomePage({ user, onNavigateCatalog, onNavigateLogin }) {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    Promise.all([api.getCategories(), api.getServices()])
      .then(([cats, svcs]) => {
        setCategories(cats);
        setServices(svcs);
      })
      .catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    onNavigateCatalog({ search: searchQuery });
  };

  const formatRp = (val) => `Rp${Number(val || 0).toLocaleString('id-ID')}`;

  return (
    <div>
      {/* Hero Section Beranda dengan Foto Kolaborasi */}
      <div className="hero-banner">
        <div
          className="hero-inner"
          style={{
            display: 'grid',
            gridTemplateColumns: '1.15fr 0.85fr',
            gap: 28,
            alignItems: 'center',
            padding: '38px 40px',
          }}
        >
          <div>
            <div className="hero-kicker">✦ PLATFORM MARKETPLACE JASA &amp; KEAHLIAN LOKAL</div>
            <h1 className="hero-title" style={{ fontSize: '2.35rem', lineHeight: 1.2, marginBottom: 12 }}>
              Temukan keahlian terbaik, lebih dekat dari yang kamu kira.
            </h1>
            <p className="hero-sub" style={{ fontSize: '1rem', marginBottom: 22 }}>
              Dari analisa pasar modal, pembuatan website, desain poster, hingga servis perangkat IT—temukan penyedia jasa tepercaya atau tawarkan keahlianmu dalam satu platform.
            </p>

            <form className="hero-search-bar" onSubmit={handleSearch}>
              <input
                className="hero-search-input"
                placeholder="🔍 Cari layanan jasa yang kamu butuhkan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                Eksplor Jasa
              </button>
            </form>

            <div style={{ display: 'flex', gap: 24, marginTop: 22, flexWrap: 'wrap', fontSize: '0.88rem' }}>
              <div><strong>✔ Terverifikasi</strong> • Penyedia jasa lokal</div>
              <div><strong>★ Transparan</strong> • Harga &amp; rating ulasan nyata</div>
              <div><strong>⚡ Real-time</strong> • Pantau tahapan status pesanan</div>
            </div>
          </div>

          <div className="desktop-only" style={{ position: 'relative' }}>
            <img
              src={LOGIN_HERO_IMAGE}
              alt="Komunitas SkillMart"
              style={{
                width: '100%',
                height: 290,
                objectFit: 'cover',
                borderRadius: 14,
                border: '3px solid rgba(255,255,255,0.25)',
                boxShadow: '0 12px 28px rgba(0,0,0,0.25)',
              }}
            />
          </div>
        </div>
      </div>

      <div className="container">
        {/* Kategori Populer Bergambar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: '1.45rem', fontWeight: 800 }}>Bidang Keahlian Populer</h2>
            <p className="muted">Pilih kategori layanan yang sesuai dengan kebutuhan proyekmu</p>
          </div>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => onNavigateCatalog({})}
          >
            Lihat Semua Katalog →
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: 16,
            marginBottom: 36,
          }}
        >
          {PRESET_IMAGES.slice(0, 4).map((item) => {
            const matchedCat = categories.find((c) =>
              item.keywords.some((k) => c.name.toLowerCase().includes(k))
            );
            return (
              <div
                key={item.id}
                className="card"
                style={{ cursor: 'pointer' }}
                onClick={() =>
                  onNavigateCatalog({
                    category: matchedCat?._id || '',
                    search: matchedCat ? '' : item.keywords[0],
                  })
                }
              >
                <div style={{ position: 'relative', height: 140 }}>
                  <img
                    src={item.main}
                    alt={item.label}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(28,25,23,0.8) 100%)',
                      display: 'flex',
                      alignItems: 'flex-end',
                      padding: 14,
                    }}
                  >
                    <span style={{ color: '#fff', fontWeight: 700, fontSize: '1rem' }}>
                      {item.label}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Layanan Jasa Unggulan */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: '1.45rem', fontWeight: 800 }}>Layanan Jasa Unggulan</h2>
            <p className="muted">Rekomendasi layanan terbaru dari para penyedia jasa di SkillMart</p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => onNavigateCatalog({})}>
            Buka Katalog Lengkap →
          </button>
        </div>

        {services.length === 0 ? (
          <div className="card card-padded" style={{ textAlign: 'center', padding: 36, marginBottom: 36 }}>
            <p className="muted" style={{ marginBottom: 12 }}>Belum ada layanan jasa yang ditambahkan.</p>
            <button className="btn btn-primary btn-sm" onClick={() => onNavigateCatalog({})}>
              Buka Katalog &amp; Tambah Jasa Pertama
            </button>
          </div>
        ) : (
          <div className="services-grid" style={{ marginBottom: 36 }}>
            {services.slice(0, 3).map((svc) => {
              const media = resolveServiceMedia(svc);
              return (
                <div className="card" key={svc._id} onClick={() => onNavigateCatalog({})} style={{ cursor: 'pointer' }}>
                  <div>
                    <div className="card-img-wrap">
                      <img src={media.main} alt={svc.title} className="card-img" />
                      <span className="card-img-badge-left">{svc.category?.name || 'Umum'}</span>
                      <span className="badge badge-green card-img-badge-right">Tersedia</span>
                    </div>
                    <div className="card-body">
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 4 }}>{svc.title}</h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                        <img src={getAvatarUrl(svc.provider?.name)} alt="" style={{ width: 22, height: 22, borderRadius: '50%' }} />
                        <span className="muted" style={{ fontSize: '0.83rem' }}>{svc.provider?.name || 'Penyedia Jasa'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                        <span className="price">{formatRp(svc.price)}</span>
                        <span className="muted" style={{ color: '#b45309', fontWeight: 600 }}>
                          ★ {svc.ratingAverage || '5.0'} ({svc.totalReviews || 0}) • {svc.estimatedDays}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Cara Kerja SkillMart */}
        <div className="card card-padded" style={{ background: '#fff', marginBottom: 24 }}>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, textAlign: 'center', marginBottom: 6 }}>
            Cara Kerja SkillMart
          </h2>
          <p className="muted" style={{ textAlign: 'center', marginBottom: 22 }}>
            Pesan layanan jasa atau tawarkan keahlianmu dalam 3 langkah mudah
          </p>

          <div className="services-grid">
            {[
              [
                '1. Pilih Layanan Jasa',
                'Jelajahi katalog berdasarkan kategori, bandingkan harga, estimasi waktu pengerjaan, portofolio, dan ulasan pelanggan.',
                'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=600&q=80',
              ],
              [
                '2. Ajukan Pesanan & Jadwal',
                'Tuliskan deskripsi kebutuhan pekerjaan secara jelas beserta target tanggal pengerjaan yang kamu harapkan.',
                'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=600&q=80',
              ],
              [
                '3. Pantau Status & Beri Rating',
                'Pantau progres status dari Menunggu Konfirmasi, Sedang Dikerjakan, hingga Selesai, lalu berikan rating bintang.',
                'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=600&q=80',
              ],
            ].map(([title, desc, imgUrl]) => (
              <div key={title} style={{ border: '1px solid #e5e0d8', borderRadius: 12, overflow: 'hidden' }}>
                <img src={imgUrl} alt={title} style={{ width: '100%', height: 130, objectFit: 'cover' }} />
                <div style={{ padding: 14 }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 4, color: '#7a1c24' }}>{title}</h3>
                  <p className="muted" style={{ fontSize: '0.86rem' }}>{desc}</p>
                </div>
              </div>
            ))}
          </div>

          {!user && (
            <div style={{ textAlign: 'center', marginTop: 22 }}>
              <button className="btn btn-primary" onClick={onNavigateLogin}>
                Daftar / Masuk Sekarang →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
