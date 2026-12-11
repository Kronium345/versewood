/**
 * Plan 05 (copied from Blinger's plan 20): links into the app. `https://versewood.expo.app/open`
 * (Universal Links / App Links) and `versewood://open` only open the app: they go to `/` (Home).
 * Nothing from the link is trusted or kept. Every other path is left alone.
 * Never throws: an unreadable link also goes to `/`.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    const url = new URL(path, 'versewood://app');
    const isOpenLink =
      url.pathname === '/open' ||
      url.pathname.startsWith('/open/') ||
      (url.protocol === 'versewood:' && url.hostname === 'open');
    return isOpenLink ? '/' : path;
  } catch {
    return '/';
  }
}
