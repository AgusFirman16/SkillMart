import { useEffect, useState } from 'react';
import { api } from '../api/api';
import { getAvatarUrl, LOGIN_HERO_IMAGE } from '../utils/images';

export default function ProfilePage({ onLogout }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getProfile()
      .then(setProfile)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="container" style={{ maxWidth: 720 }}>
      {error && <div className="alert alert-error">{error}</div>}
      {!profile ? (
        <p className="muted">Memuat profil...</p>
      ) : (
        <div className="card">
          <div
            style={{
              height: 150,
              backgroundImage: `url(${LOGIN_HERO_IMAGE})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              position: 'relative',
            }}
          >
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(122,28,36,0.65)' }} />
          </div>

          <div className="card-padded" style={{ marginTop: -46, position: 'relative' }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, marginBottom: 18 }}>
              <img
                src={getAvatarUrl(profile.name)}
                alt={profile.name}
                style={{ width: 84, height: 84, borderRadius: '50%', border: '4px solid #fff', boxShadow: '0 4px 12px rgba(0,0,0,0.12)' }}
              />
              <div>
                <h2 style={{ fontSize: '1.4rem' }}>{profile.name}</h2>
                <span className="badge badge-maroon" style={{ textTransform: 'capitalize' }}>{profile.role}</span>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 12, fontSize: '0.95rem', background: '#faf8f5', padding: 16, borderRadius: 10, border: '1px solid #e5e0d8' }}>
              <div><strong>Alamat Email:</strong> {profile.email}</div>
              <div><strong>Kontak / WhatsApp:</strong> {profile.contact || '-'}</div>
              <div><strong>Bio &amp; Keahlian:</strong> {profile.bio || 'Anggota Komunitas Profesional SkillMart'}</div>
            </div>

            <button className="btn btn-danger" style={{ marginTop: 20 }} onClick={onLogout}>
              Keluar dari Akun
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
