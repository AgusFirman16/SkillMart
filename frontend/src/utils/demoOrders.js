const STORAGE_KEY = 'skillmart_demo_orders';

function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

export function getDemoOrdersForUser(user) {
  if (!user) return [];
  const all = readAll();
  // Untuk penyedia jasa / admin, tampilkan pesanan Demo Katalog agar alur status dapat diuji langsung di browser yang sama
  if (user.role === 'penyedia' || user.role === 'admin') {
    return all;
  }
  const uid = String(user._id || user.id || '');
  const uEmail = String(user.email || '').trim().toLowerCase();
  return all.filter((o) => {
    const cid = String(o.customer?._id || o.customer?.id || '');
    const cEmail = String(o.customer?.email || '').trim().toLowerCase();
    return (uid && cid === uid) || (uEmail && cEmail === uEmail);
  });
}

export function addDemoOrder({
  user,
  service,
  requirementDescription,
  scheduledDate,
  paymentMethod,
  payNow,
}) {
  const basePrice = Number(service.price || 0);
  const feeRate = service.provider?.isPremium || user?.isPremium ? 5 : 10;
  const platformFee = Math.round((basePrice * feeRate) / 100);
  const totalAmount = basePrice + platformFee;
  const id = `demo-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  const newOrder = {
    _id: id,
    isDemo: true,
    customer: {
      _id: user._id || user.id,
      name: user.name,
      email: user.email,
      isPremium: Boolean(user.isPremium),
    },
    provider: {
      _id: service.provider?._id || 'demo-provider',
      name: service.provider?.name || 'Penyedia Jasa',
      email: service.provider?.email || '',
      isPremium: Boolean(service.provider?.isPremium),
    },
    service: {
      _id: service._id,
      title: service.title,
      price: basePrice,
      estimatedDays: service.estimatedDays,
      image: service.image,
      category: service.category,
    },
    requirementDescription,
    scheduledDate,
    status: 'Menunggu Konfirmasi',
    servicePrice: basePrice,
    platformFeeRate: feeRate,
    platformFee,
    totalAmount,
    providerEarnings: basePrice,
    paymentMethod: paymentMethod || 'QRIS SkillMart',
    paymentStatus: payNow ? 'Lunas (Escrow SkillMart)' : 'Belum Dibayar',
    paidAt: payNow ? new Date().toISOString() : null,
    createdAt: new Date().toISOString(),
  };

  const all = readAll();
  writeAll([newOrder, ...all]);
  return newOrder;
}

export function payDemoOrder(orderId, paymentMethod) {
  const all = readAll();
  let updated = null;
  const next = all.map((o) => {
    if (o._id !== orderId) return o;
    updated = {
      ...o,
      paymentMethod: paymentMethod || o.paymentMethod || 'QRIS SkillMart',
      paymentStatus: 'Lunas (Escrow SkillMart)',
      paidAt: new Date().toISOString(),
    };
    return updated;
  });
  writeAll(next);
  return updated;
}

export function updateDemoOrderStatus(orderId, newStatus) {
  const all = readAll();
  let updated = null;
  const next = all.map((o) => {
    if (o._id !== orderId) return o;
    const isRefund =
      newStatus === 'Dibatalkan' && o.paymentStatus === 'Lunas (Escrow SkillMart)';
    updated = {
      ...o,
      status: newStatus,
      paymentStatus: isRefund ? 'Dikembalikan (Refund)' : o.paymentStatus,
    };
    return updated;
  });
  writeAll(next);
  return updated;
}
