'use client';

import React, { useEffect, useState } from 'react';

const PARTICLES = [
  { tx: '-54px', ty: '-42px', color: '#818cf8' },
  { tx: '58px', ty: '-38px', color: '#2dd4bf' },
  { tx: '-36px', ty: '-68px', color: '#38bdf8' },
  { tx: '36px', ty: '-64px', color: '#f59e0b' },
  { tx: '-68px', ty: '12px', color: '#4ade80' },
  { tx: '68px', ty: '16px', color: '#818cf8' },
  { tx: '-24px', ty: '48px', color: '#2dd4bf' },
  { tx: '28px', ty: '46px', color: '#fb923c' },
];

export function ParticleBurst({ trigger }: { trigger: number }) {
  const [visibleKey, setVisibleKey] = useState<number | null>(null);

  useEffect(() => {
    if (trigger === 0) return;
    setVisibleKey(trigger);
    const t = setTimeout(() => setVisibleKey(null), 700);
    return () => clearTimeout(t);
  }, [trigger]);

  if (!visibleKey) return null;

  return (
    <div
      key={visibleKey}
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
      aria-hidden="true"
    >
      <div className="relative h-4 w-4">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="particle-dot absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={
              {
                backgroundColor: p.color,
                boxShadow: `0 0 12px ${p.color}`,
                '--tx': p.tx,
                '--ty': p.ty,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
