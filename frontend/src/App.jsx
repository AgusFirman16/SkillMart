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

  // Sinkronisasi profil user otomatis dari server agar _id, email, nama, dan role selalu akurat
  useEffect(() => {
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
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar user={user} currentPage={page} onNavigate={setPage} onLogout={handleLogout} />
      <div style={{ flex: 1 }}>
        {page === 'home' && (
          <HomePage
            user={user}
            onNavigateCatalog={() => setPage('catalog')}
            onNavigateLogin={() => setPage('login')}
          />
        )}
        {page === 'catalog' && (
          <CatalogPage
            user={user}
            onRequireLogin={() => setPage('login')}
            onOrderSuccess={() => setPage('orders')}
          />
        )}
        {page === 'orders' && user && <OrdersPage user={user} />}
        {page === 'profile' && user && (
          <ProfilePage
            onLogout={handleLogout}
            onUserUpdated={(u) => setUser((prev) => ({ ...prev, ...u }))}
          />
        )}
      </div>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <div>
            <strong style={{ color: '#fff', fontSize: '1rem' }}>✦ SkillMart</strong>
            <span style={{ marginLeft: 10 }}>Keahlian lokal, solusi yang lebih dekat.</span>
          </div>
          <div>© 2026 SkillMart — Kelompok 6 Universitas MDP</div>
        </div>
      </footer>
    </div>
  );
}
