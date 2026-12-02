'use client';

import React, { useEffect, useState } from 'react';

const PARTICLES = [
  { tx: '-50px', ty: '-40px', color: 'var(--sage)' },
  { tx: '54px', ty: '-36px', color: 'var(--blue)' },
  { tx: '-34px', ty: '-62px', color: 'var(--sand)' },
  { tx: '34px', ty: '-58px', color: 'var(--spark)' },
  { tx: '-62px', ty: '12px', color: 'var(--sage)' },
  { tx: '62px', ty: '16px', color: 'var(--blue)' },
  { tx: '-24px', ty: '46px', color: 'var(--sand)' },
  { tx: '26px', ty: '44px', color: 'var(--spark)' },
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
            className="particle-dot absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={
              {
                backgroundColor: p.color,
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
