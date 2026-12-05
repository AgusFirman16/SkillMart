import { useState } from 'react';
import { getAvatarUrl } from '../utils/images';

export default function Navbar({ user, currentPage, onNavigate, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const go = (page) => {
    onNavigate(page);
    setMenuOpen(false);
  };

  const ordersMenuLabel = user?.role === 'penyedia' ? 'Pesanan Masuk' : 'Pesanan Saya';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="hamburger-btn" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
            ☰
          </button>
          <div className="brand-wrap" onClick={() => go('home')}>
            <div className="brand-icon">✦</div>
            <span className="brand">SkillMart</span>
          </div>
        </div>

        <nav className="nav-links">
          <button className={`nav-btn ${currentPage === 'home' ? 'active' : ''}`} onClick={() => go('home')}>
            Beranda
          </button>
          <button className={`nav-btn ${currentPage === 'catalog' ? 'active' : ''}`} onClick={() => go('catalog')}>
            Katalog Jasa
          </button>
          {user && (
            <button className={`nav-btn ${currentPage === 'orders' ? 'active' : ''}`} onClick={() => go('orders')}>
              {ordersMenuLabel}
            </button>
          )}
          {user && (
            <button className={`nav-btn ${currentPage === 'profile' ? 'active' : ''}`} onClick={() => go('profile')}>
              Profil
            </button>
          )}
        </nav>

        <div className="nav-user">
          <span className="muted desktop-only" style={{ fontSize: '0.84rem' }}>📍 Palembang</span>
          {user ? (
            <>
              <img
                src={getAvatarUrl(user.name)}
                alt={user.name}
                className="avatar-img"
                title={user.name}
                onClick={() => go('profile')}
                style={{ cursor: 'pointer' }}
              />
              <button className="btn btn-outline btn-sm desktop-only" onClick={onLogout}>
                Keluar
              </button>
            </>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={() => go('login')}>
              Masuk / Daftar
            </button>
          )}
        </div>
      </div>

      <div className={`mobile-menu ${menuOpen ? 'open' : ''}`}>
        <button className="nav-btn" style={{ textAlign: 'left' }} onClick={() => go('home')}>Beranda</button>
        <button className="nav-btn" style={{ textAlign: 'left' }} onClick={() => go('catalog')}>Katalog Jasa</button>
        {user && (
          <>
            <button className="nav-btn" style={{ textAlign: 'left' }} onClick={() => go('orders')}>{ordersMenuLabel}</button>
            <button className="nav-btn" style={{ textAlign: 'left' }} onClick={() => go('profile')}>Profil</button>
            <button className="nav-btn" style={{ textAlign: 'left', color: '#b91c1c' }} onClick={onLogout}>Keluar ({user.name})</button>
          </>
        )}
        {!user && (
          <button className="nav-btn" style={{ textAlign: 'left' }} onClick={() => go('login')}>Masuk / Daftar</button>
        )}
      </div>
    </header>
  );
}
