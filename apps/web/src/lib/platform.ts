'use client';

import { useEffect, useState } from 'react';

export type DevicePlatform = 'ios' | 'desktop';

export interface PlatformInfo {
  platform: DevicePlatform;
  isStandalonePwa: boolean;
  isElectron: boolean;
  ready: boolean;
}

export function useDevicePlatform(): PlatformInfo {
  const [info, setInfo] = useState<PlatformInfo>({
    platform: 'desktop',
    isStandalonePwa: false,
    isElectron: false,
    ready: false,
  });

  useEffect(() => {
    const isElectron = Boolean(window.groundedDesktop);
    const ua = navigator.userAgent || '';
    const isIos =
      !isElectron &&
      (/iPad|iPhone|iPod/.test(ua) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
    const isStandalonePwa =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

    setInfo({
      platform: isIos ? 'ios' : 'desktop',
      isStandalonePwa,
      isElectron,
      ready: true,
    });
  }, []);

  return info;
}
