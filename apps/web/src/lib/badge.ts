export async function syncAppBadge(remainingCount: number): Promise<void> {
  if (typeof navigator === 'undefined') return;
  const nav = navigator as Navigator & {
    setAppBadge?: (contents?: number) => Promise<void>;
    clearAppBadge?: () => Promise<void>;
  };
  try {
    if (remainingCount > 0 && typeof nav.setAppBadge === 'function') {
      await nav.setAppBadge(remainingCount);
    } else if (remainingCount <= 0 && typeof nav.clearAppBadge === 'function') {
      await nav.clearAppBadge();
    }
  } catch {
    // Badge API is optional across browsers
  }
}
