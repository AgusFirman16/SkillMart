import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import CatalogPage from './pages/CatalogPage';
import OrdersPage from './pages/OrdersPage';
import ProfilePage from './pages/ProfilePage';
import { api } from './api/api';

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('skillmart_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [page, setPage] = useState('home');
  const [categories, setCategories] = useState([]);
  const [catalogFilter, setCatalogFilter] = useState({ search: '', category: '', serviceId: '' });

  useEffect(() => {
    api.getCategories().then(setCategories).catch(() => {});

    const token = localStorage.getItem('skillmart_token');
    if (token) {
      api.getProfile()
        .then((freshUser) => {
          if (freshUser && (freshUser._id || freshUser.id)) {
            const normalized = {
              _id: freshUser._id || freshUser.id,
              name: freshUser.name,
              email: freshUser.email,
              role: freshUser.role,
              isPremium: freshUser.isPremium,
              premiumPlan: freshUser.premiumPlan,
            };
            localStorage.setItem('skillmart_user', JSON.stringify(normalized));
            setUser(normalized);
          }
        })
        .catch(() => {});
    }
  }, []);

  const navigateToCatalog = (opts = {}) => {
    setCatalogFilter({
      search: opts.search || '',
      category: opts.category || '',
      serviceId: opts.serviceId || '',
      ts: Date.now(),
    });
    setPage('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateSection = (sectionId) => {
    const scrollToEl = () => {
      const el = document.getElementById(sectionId);
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 130;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    };

    if (page !== 'home') {
      setPage('home');
      setTimeout(scrollToEl, 120);
    } else {
      scrollToEl();
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('skillmart_token');
    localStorage.removeItem('skillmart_user');
    setUser(null);
    setPage('login');
  };

  if (page === 'login') {
    return (
      <LoginPage
        onSuccess={(u) => {
          setUser(u);
          setPage('home');
        }}
        onBackToCatalog={() => setPage('home')}
      />
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--fv-bg)' }}>
      <Navbar
        user={user}
        currentPage={page}
        onNavigate={(nextPage) => {
          if (nextPage === 'catalog') {
            navigateToCatalog({});
          } else {
            setPage(nextPage);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        onNavigateSection={handleNavigateSection}
        onSearch={(search) => navigateToCatalog({ search })}
        onLogout={handleLogout}
      />

      <main style={{ flex: 1 }}>
        {page === 'home' && (
          <HomePage
            user={user}
            categories={categories}
            onNavigateCatalog={navigateToCatalog}
            onNavigateLogin={() => setPage('login')}
            onNavigateProfile={() => setPage(user ? 'profile' : 'login')}
          />
        )}
        {page === 'catalog' && (
          <CatalogPage
            user={user}
            initialFilter={catalogFilter}
            onRequireLogin={() => setPage('login')}
            onOrderSuccess={() => setPage('orders')}
            onCategoriesUpdated={setCategories}
          />
        )}
        {page === 'orders' && user && <OrdersPage user={user} />}
        {page === 'profile' && user && (
          <ProfilePage
            onLogout={handleLogout}
            onUserUpdated={(u) => setUser((prev) => ({ ...prev, ...u }))}
          />
        )}
      </main>

      <footer className="fv-footer">
        <div className="fv-footer-inner">
          <div className="fv-footer-cols">
            <div className="fv-footer-col">
              <h4>Kategori</h4>
              <ul>
                {categories.length > 0 ? (
                  categories.slice(0, 6).map((c) => (
                    <li key={c._id}>
                      <button onClick={() => navigateToCatalog({ category: c._id })}>{c.name}</button>
                    </li>
                  ))
                ) : (
                  <>
                    <li><button onClick={() => navigateToCatalog({ search: 'web' })}>Pemrograman &amp; Web</button></li>
                    <li><button onClick={() => navigateToCatalog({ search: 'desain' })}>Desain Grafis</button></li>
                    <li><button onClick={() => navigateToCatalog({ search: 'video' })}>Video &amp; Animasi</button></li>
                    <li><button onClick={() => navigateToCatalog({ search: 'laptop' })}>Servis Perangkat IT</button></li>
                    <li><button onClick={() => navigateToCatalog({ search: 'trading' })}>Analisa Pasar Modal</button></li>
                  </>
                )}
              </ul>
            </div>

            <div className="fv-footer-col">
              <h4>Untuk Pelanggan</h4>
              <ul>
                <li><button onClick={() => navigateToCatalog({})}>Jelajahi katalog jasa</button></li>
                <li><button onClick={() => setPage(user ? 'orders' : 'login')}>Pantau pesanan saya</button></li>
                <li><button onClick={() => setPage(user ? 'profile' : 'login')}>Member VIP PRO</button></li>
                <li><button onClick={() => handleNavigateSection('faq')}>Jaminan Escrow SkillMart</button></li>
              </ul>
            </div>

            <div className="fv-footer-col">
              <h4>Untuk Penyedia Jasa</h4>
              <ul>
                <li><button onClick={() => setPage('login')}>Mulai tawarkan keahlian</button></li>
                <li><button onClick={() => setPage(user ? 'profile' : 'login')}>SkillMart Seller PRO</button></li>
                <li><button onClick={() => setPage(user ? 'orders' : 'login')}>Kelola pesanan masuk</button></li>
              </ul>
            </div>

            <div className="fv-footer-col">
              <h4>Tentang SkillMart</h4>
              <ul>
                <li><button onClick={() => setPage('home')}>Tentang platform</button></li>
                <li><button onClick={() => handleNavigateSection('freelancer-stories')}>Cerita freelancer</button></li>
                <li><button onClick={() => handleNavigateSection('faq')}>Pertanyaan umum (FAQ)</button></li>
              </ul>
            </div>
          </div>

          <div className="fv-footer-bottom">
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <span className="fv-logo" style={{ fontSize: '1.35rem', color: '#74767e' }}>
                skillmart<span className="fv-logo-dot" style={{ fontSize: '1.5rem' }}>.</span>
              </span>
              <span>© 2026 SkillMart — Kelompok 6 Universitas MDP</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: '0.84rem' }}>
              <span>Bahasa Indonesia</span>
              <span>IDR (Rp)</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
