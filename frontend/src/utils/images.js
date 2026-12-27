export const PRESET_IMAGES = [
  {
    id: 'trading',
    label: 'Trading & Pasar Modal',
    keywords: ['trading', 'pasar modal', 'saham', 'crypto', 'investasi', 'analisa', 'keuangan', 'finansial'],
    main: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=900&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1642790106117-e829e14a795f?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=600&q=80',
    ],
  },
  {
    id: 'web',
    label: 'Pembuatan Website & Aplikasi',
    keywords: ['web', 'website', 'aplikasi', 'coding', 'react', 'program', 'toko online', 'landing page', 'ui', 'ux'],
    main: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=600&q=80',
    ],
  },
  {
    id: 'desain',
    label: 'Desain Poster & Grafis',
    keywords: ['desain', 'poster', 'logo', 'grafis', 'banner', 'ilustrasi', 'brand', 'canva', 'figma'],
    main: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=900&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1572044162444-ad60f128bdea?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=600&q=80',
    ],
  },
  {
    id: 'video',
    label: 'Editing Video & Multimedia',
    keywords: ['video', 'editing', 'reels', 'tiktok', 'youtube', 'animasi', 'multimedia', 'motion'],
    main: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=900&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1536240478700-b869070f9279?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    ],
  },
  {
    id: 'laptop',
    label: 'Servis Laptop & Perangkat IT',
    keywords: ['laptop', 'servis', 'komputer', 'pc', 'instal', 'jaringan', 'hardware', 'windows'],
    main: 'https://images.unsplash.com/photo-1588702547919-26089e690ecc?auto=format&fit=crop&w=900&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=600&q=80',
    ],
  },
  {
    id: 'foto',
    label: 'Fotografi & Dokumentasi',
    keywords: ['foto', 'fotografi', 'wisuda', 'produk', 'kamera', 'wedding', 'acara'],
    main: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1520390138845-fd2d229dd553?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80',
    ],
  },
  {
    id: 'les',
    label: 'Les Privat & Edukasi',
    keywords: ['les', 'privat', 'belajar', 'matematika', 'bahasa', 'kursus', 'mentor', 'tugas'],
    main: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1513258496099-48168024aec0?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=600&q=80',
    ],
  },
];

export const LOGIN_HERO_IMAGE = '/images/hero-purple-bg.jpg';

export function getCustomServiceImageMap() {
  try {
    return JSON.parse(localStorage.getItem('skillmart_service_images') || '{}');
  } catch {
    return {};
  }
}

export function saveCustomServiceImage(serviceId, imageUrl) {
  if (!serviceId || !imageUrl) return;
  const map = getCustomServiceImageMap();
  map[serviceId] = imageUrl;
  localStorage.setItem('skillmart_service_images', JSON.stringify(map));
}

export function resolveServiceMedia(service) {
  if (!service) return PRESET_IMAGES[0];
  const customMap = getCustomServiceImageMap();
  const customUrl = service.image || customMap[service._id];

  const text = `${service.title || ''} ${service.description || ''} ${service.category?.name || ''}`.toLowerCase();
  let matched = PRESET_IMAGES.find((p) => p.keywords.some((k) => text.includes(k)));

  if (!matched) {
    // Deterministic fallback based on ID character sum so cards look varied
    const sum = String(service._id || service.title || '0')
      .split('')
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    matched = PRESET_IMAGES[sum % PRESET_IMAGES.length];
  }

  if (customUrl) {
    return {
      ...matched,
      main: customUrl,
    };
  }
  return matched;
}

const CHARACTER_AVATAR_POOL = [
  '/images/person-bima.jpg',
  '/images/person-nabila.jpg',
  '/images/person-raka.jpg',
  '/images/person-alya.jpg',
  '/images/person-dimas.jpg',
  '/images/person-sinta.jpg',
  '/images/person-arif.jpg',
  '/images/person-kirana.jpg',
];

export function getAvatarUrl(name = 'User', customAvatar = '') {
  if (customAvatar) return customAvatar;
  const lower = String(name || '').toLowerCase();
  if (lower.includes('raka')) return '/images/person-bima.jpg';
  if (lower.includes('nabila')) return '/images/person-nabila.jpg';
  if (lower.includes('dimas')) return '/images/person-raka.jpg';
  if (lower.includes('alya')) return '/images/person-alya.jpg';
  if (lower.includes('bima')) return '/images/person-dimas.jpg';
  if (lower.includes('sinta')) return '/images/person-sinta.jpg';
  if (lower.includes('arif')) return '/images/person-arif.jpg';
  if (lower.includes('kirana')) return '/images/person-kirana.jpg';
  const sum = String(name || 'SkillMart')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return CHARACTER_AVATAR_POOL[sum % CHARACTER_AVATAR_POOL.length];
}
