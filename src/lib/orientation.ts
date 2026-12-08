export function isLandscapeViewport(): boolean {
  if (typeof window === 'undefined') return true;
  return window.innerWidth >= window.innerHeight;
}

export async function tryLockLandscapeAndFullscreen(): Promise<boolean> {
  let ok = false;
  try {
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) {
      await el.requestFullscreen();
    }
  } catch {
    // Beberapa browser iOS/iframe menolak fullscreen, tetap aman
  }
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    if (orientation && typeof orientation.lock === 'function') {
      await orientation.lock('landscape');
      ok = true;
    }
  } catch {
    // Fallback ke overlay visual
  }
  return ok;
}
