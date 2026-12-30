import { useState } from 'react';
import { getAvatarUrl } from '../utils/images';

export default function Navbar({
  user,
  currentPage,
  onNavigate,
  onNavigateSection,
  onSearch,
  onLogout,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const go = (page) => {
    onNavigate(page);
    setMenuOpen(false);
  };

  const goSection = (sectionId) => {
    if (onNavigateSection) {
      onNavigateSection(sectionId);
    } else {
      onNavigate('home');
    }
    setMenuOpen(false);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(searchTerm);
    } else {
      onNavigate('catalog');
    }
    setMenuOpen(false);
  };

  const ordersMenuLabel =
    user?.role === 'admin'
      ? 'Semua Pesanan'
      : user?.role === 'penyedia'
      ? 'Pesanan Masuk'
      : 'Pesanan Saya';
  const showInlineSearch = currentPage !== 'home';

  return (
    <header className="fv-header">
      <div className="fv-navbar">
        <div className="fv-nav-left">
          <button
            className="hamburger-btn"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menu"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <div className="fv-logo" onClick={() => go('home')} role="button" tabIndex={0}>
            <span>skillmart</span>
            <span className="fv-logo-dot">.</span>
          </div>

          <button
            type="button"
            className="fv-categories-btn"
            onClick={() => go('catalog')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
            <span>Kategori</span>
          </button>

          {showInlineSearch && (
            <form className="fv-nav-search" onSubmit={handleSearchSubmit}>
              <input
                type="text"
                className="fv-nav-search-input"
                placeholder="Layanan apa yang kamu cari?"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <button type="submit" className="fv-nav-search-btn" aria-label="Cari layanan">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>
            </form>
          )}
        </div>

        <div className="fv-nav-right">
          <nav className="fv-nav-links">
            <button
              className={`fv-nav-link ${currentPage === 'catalog' ? 'active' : ''}`}
              onClick={() => go('catalog')}
            >
              Jelajahi Jasa
            </button>
            {user ? (
              <>
                <button
                  className={`fv-nav-link ${currentPage === 'orders' ? 'active' : ''}`}
                  onClick={() => go('orders')}
                >
                  {ordersMenuLabel}
                </button>
                <button
                  className={`fv-nav-link ${currentPage === 'profile' ? 'active' : ''}`}
                  onClick={() => go('profile')}
                >
                  Profil
                </button>
              </>
            ) : (
              <button
                className="fv-nav-link"
                onClick={() => go('login')}
              >
                Tawarkan Jasa
              </button>
            )}
            <span className="fv-nav-link" style={{ color: 'var(--fv-muted)', cursor: 'default' }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              <span>ID</span>
            </span>
          </nav>

          <span className="fv-nav-divider" />

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button
                className="fv-user-chip"
                onClick={() => go('profile')}
                title={user.name}
              >
                <span className="fv-avatar-wrap">
                  <img src={getAvatarUrl(user.name)} alt={user.name} className="avatar-img" />
                  <span className="fv-online-dot" />
                </span>
              </button>
              <button className="btn btn-outline btn-sm desktop-only" onClick={onLogout}>
                Keluar
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <button className="fv-nav-link desktop-only" onClick={() => go('login')}>
                Masuk
              </button>
              <button className="fv-join-btn" onClick={() => go('login')}>
                Gabung
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Sub-Navigation Links (Matching Live Fiverr.com Screenshots) */}
      <div className="fv-subnav-wrap">
        <div className="fv-subnav">
          <button className="fv-subnav-item" onClick={() => goSection('business-essentials')}>
            Kebutuhan bisnis
          </button>
          <button className="fv-subnav-item" onClick={() => goSection('all-categories')}>
            Semua kategori
          </button>
          <button className="fv-subnav-item" onClick={() => goSection('freelancer-stories')}>
            Cerita freelancer
          </button>
          <button className="fv-subnav-item" onClick={() => goSection('pro-experts')}>
            Talenta PRO
          </button>
          <button className="fv-subnav-item" onClick={() => goSection('faq')}>
            FAQ
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <div className={`mobile-menu ${menuOpen ? 'open' : ''}`}>
        <form className="fv-nav-search" style={{ display: 'flex', maxWidth: '100%' }} onSubmit={handleSearchSubmit}>
          <input
            type="text"
            className="fv-nav-search-input"
            placeholder="Cari layanan jasa..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button type="submit" className="fv-nav-search-btn" aria-label="Cari">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>
        </form>
        <button className="fv-nav-link" style={{ textAlign: 'left' }} onClick={() => go('home')}>
          Beranda
        </button>
        <button className="fv-nav-link" style={{ textAlign: 'left' }} onClick={() => go('catalog')}>
          Jelajahi Jasa
        </button>
        {user ? (
          <>
            <button className="fv-nav-link" style={{ textAlign: 'left' }} onClick={() => go('orders')}>
              {ordersMenuLabel}
            </button>
            <button className="fv-nav-link" style={{ textAlign: 'left' }} onClick={() => go('profile')}>
              Profil ({user.name})
            </button>
            <button className="fv-nav-link" style={{ textAlign: 'left', color: 'var(--fv-danger)' }} onClick={onLogout}>
              Keluar
            </button>
          </>
        ) : (
          <button className="fv-nav-link" style={{ textAlign: 'left', color: 'var(--fv-accent-bright)' }} onClick={() => go('login')}>
            Masuk / Gabung
          </button>
        )}
      </div>
    </header>
  );
}
