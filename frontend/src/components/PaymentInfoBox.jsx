import { useState } from 'react';

export default function PaymentInfoBox({ method, amount }) {
  const [copied, setCopied] = useState('');

  const formatRp = (val) => `Rp${Number(val || 0).toLocaleString('id-ID')}`;

  const copyText = (text, label) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(label);
    setTimeout(() => setCopied(''), 2000);
  };

  if (method === 'QRIS SkillMart') {
    return (
      <div
        style={{
          background: 'var(--fv-surface)',
          border: '1.5px solid var(--fv-accent)',
          borderRadius: 10,
          padding: 14,
          textAlign: 'center',
          marginTop: 8,
          marginBottom: 14,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid var(--fv-border)',
            paddingBottom: 8,
            marginBottom: 10,
          }}
        >
          <span style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--fv-text-strong)', letterSpacing: '0.04em' }}>
            QRIS
          </span>
          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--fv-muted)' }}>
            GPN • Standar Pembayaran Nasional
          </span>
        </div>

        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--fv-text-strong)' }}>
          SKILLMART ESCROW OFFICIAL
        </div>
        <div style={{ fontSize: '0.74rem', color: 'var(--fv-muted)', marginBottom: 8 }}>
          NMID: ID10260088240144 • Palembang
        </div>

        {/* Keep QR container white so QR scanners read cleanly */}
        <div
          style={{
            display: 'inline-block',
            padding: 10,
            background: '#ffffff',
            borderRadius: 8,
          }}
        >
          <svg width="144" height="144" viewBox="0 0 29 29" shapeRendering="crispEdges">
            <rect width="29" height="29" fill="#ffffff" />
            <rect x="1" y="1" width="7" height="7" fill="#160a2e" />
            <rect x="2" y="2" width="5" height="5" fill="#ffffff" />
            <rect x="3" y="3" width="3" height="3" fill="#7c3aed" />
            <rect x="21" y="1" width="7" height="7" fill="#160a2e" />
            <rect x="22" y="2" width="5" height="5" fill="#ffffff" />
            <rect x="23" y="3" width="3" height="3" fill="#7c3aed" />
            <rect x="1" y="21" width="7" height="7" fill="#160a2e" />
            <rect x="2" y="22" width="5" height="5" fill="#ffffff" />
            <rect x="3" y="23" width="3" height="3" fill="#7c3aed" />
            <rect x="20" y="20" width="5" height="5" fill="#160a2e" />
            <rect x="21" y="21" width="3" height="3" fill="#ffffff" />
            <rect x="22" y="22" width="1" height="1" fill="#160a2e" />
            {[
              [9,1],[11,1],[14,1],[16,1],[18,1],
              [9,2],[12,2],[15,2],[19,2],
              [10,3],[11,3],[13,3],[16,3],[17,3],
              [9,4],[12,4],[14,4],[18,4],
              [10,5],[13,5],[15,5],[17,5],[19,5],
              [9,6],[11,6],[13,6],[15,6],[17,6],
              [9,7],[12,7],[16,7],[19,7],
              [1,9],[3,9],[5,9],[7,9],[9,9],[11,9],[14,9],[17,9],[21,9],[24,9],[26,9],
              [2,10],[6,10],[10,10],[12,10],[15,10],[18,10],[22,10],[25,10],[27,10],
              [1,11],[4,11],[6,11],[8,11],[11,11],[13,11],[16,11],[19,11],[23,11],[26,11],
              [3,12],[5,12],[9,12],[12,12],[14,12],[17,12],[20,12],[22,12],[25,12],[27,12],
              [1,13],[2,13],[6,13],[8,13],[10,13],[13,13],[15,13],[18,13],[21,13],[24,13],
              [2,14],[4,14],[7,14],[11,14],[14,14],[16,14],[19,14],[23,14],[26,14],[27,14],
              [1,15],[5,15],[6,15],[9,15],[12,15],[15,15],[17,15],[20,15],[22,15],[25,15],
              [3,16],[7,16],[10,16],[13,16],[16,16],[18,16],[21,16],[24,16],[27,16],
              [1,17],[4,17],[6,17],[8,17],[11,17],[14,17],[19,17],[23,17],[25,17],
              [2,18],[5,18],[9,18],[12,18],[15,18],[17,18],[20,18],[22,18],[26,18],
              [1,19],[3,19],[6,19],[10,19],[13,19],[16,19],[18,19],[25,19],[27,19],
              [9,21],[11,21],[13,21],[16,21],[18,21],[26,21],
              [10,22],[12,22],[15,22],[17,22],[19,22],[27,22],
              [9,23],[11,23],[14,23],[16,23],[25,23],[26,23],
              [10,24],[13,24],[15,24],[18,24],[27,24],
              [9,25],[12,25],[14,25],[17,25],[19,25],[21,25],[24,25],[26,25],
              [10,26],[11,26],[15,26],[18,26],[20,26],[23,26],[25,26],[27,26],
              [9,27],[13,27],[16,27],[19,27],[22,27],[24,27],[26,27],
            ].map(([x, y], i) => (
              <rect key={i} x={x} y={y} width="1" height="1" fill="#160a2e" />
            ))}
          </svg>
        </div>

        {amount !== undefined && (
          <div style={{ marginTop: 8, fontSize: '0.88rem', fontWeight: 700, color: 'var(--fv-accent-bright)' }}>
            Nominal scan: {formatRp(amount)}
          </div>
        )}
        <div style={{ fontSize: '0.74rem', color: 'var(--fv-muted)', marginTop: 4 }}>
          Scan barcode QRIS di atas melalui M-Banking, GoPay, OVO, DANA, atau ShopeePay.
        </div>
      </div>
    );
  }

  if (method === 'Virtual Account Bank') {
    const banks = [
      { bank: 'Bank BCA', no: '8801 2428 2401 44', name: 'PT SkillMart Escrow Indonesia' },
      { bank: 'Bank Mandiri', no: '8902 2428 2401 44', name: 'PT SkillMart Escrow Indonesia' },
      { bank: 'Bank BRI', no: '7703 2428 2401 44', name: 'PT SkillMart Escrow Indonesia' },
    ];
    return (
      <div
        style={{
          background: 'var(--fv-surface)',
          border: '1px solid var(--fv-border)',
          borderRadius: 10,
          padding: 12,
          marginTop: 8,
          marginBottom: 14,
          fontSize: '0.83rem',
        }}
      >
        <div style={{ fontWeight: 700, color: 'var(--fv-text-strong)', marginBottom: 6 }}>
          Nomor Virtual Account resmi SkillMart
        </div>
        {amount !== undefined && (
          <div style={{ marginBottom: 8, fontSize: '0.82rem', color: 'var(--fv-muted)' }}>
            Total transfer: <strong style={{ color: 'var(--fv-accent-bright)' }}>{formatRp(amount)}</strong>
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {banks.map((b) => (
            <div
              key={b.bank}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--fv-card)',
                padding: '8px 10px',
                borderRadius: 6,
                border: '1px solid var(--fv-border)',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, color: 'var(--fv-text-strong)' }}>{b.bank}</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--fv-accent-bright)', letterSpacing: '0.02em' }}>
                  {b.no}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--fv-muted)' }}>a.n. {b.name}</div>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ fontSize: '0.74rem', padding: '4px 10px' }}
                onClick={() => copyText(b.no.replace(/\s+/g, ''), b.bank)}
              >
                {copied === b.bank ? 'Tersalin' : 'Salin'}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const ewallets = [
    { app: 'DANA / GoPay / OVO / ShopeePay', no: '0812-7890-6600', name: 'SkillMart Official Escrow' },
  ];
  return (
    <div
      style={{
        background: 'var(--fv-surface)',
        border: '1px solid var(--fv-border)',
        borderRadius: 10,
        padding: 12,
        marginTop: 8,
        marginBottom: 14,
        fontSize: '0.83rem',
      }}
    >
      <div style={{ fontWeight: 700, color: 'var(--fv-text-strong)', marginBottom: 6 }}>
        Nomor E-Wallet resmi SkillMart (SkillPay)
      </div>
      {amount !== undefined && (
        <div style={{ marginBottom: 8, fontSize: '0.82rem', color: 'var(--fv-muted)' }}>
          Nominal pembayaran: <strong style={{ color: 'var(--fv-accent-bright)' }}>{formatRp(amount)}</strong>
        </div>
      )}
      {ewallets.map((ew) => (
        <div
          key={ew.app}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'var(--fv-card)',
            padding: '8px 10px',
            borderRadius: 6,
            border: '1px solid var(--fv-border)',
          }}
        >
          <div>
            <div style={{ fontWeight: 700, color: 'var(--fv-text-strong)' }}>{ew.app}</div>
            <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--fv-accent-bright)' }}>
              {ew.no}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--fv-muted)' }}>a.n. {ew.name}</div>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ fontSize: '0.74rem', padding: '4px 10px' }}
            onClick={() => copyText('081278906600', 'ewallet')}
          >
            {copied === 'ewallet' ? 'Tersalin' : 'Salin nomor'}
          </button>
        </div>
      ))}
    </div>
  );
}
