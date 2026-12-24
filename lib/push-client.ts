/** Phone order alerts in the browser (plan C3). Every step is skipped quietly when unsupported. */

/** VAPID public key in base64url, turned into the bytes the browser wants. */
export function keyBytes(base64url: string): Uint8Array {
  const padded = (base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export const pushSupported = (): boolean =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window;

/**
 * Registers the kitchen service worker, subscribes this phone and saves it for the shop, so new
 * orders ring even when the kitchen page is closed. Returns true when the phone is saved.
 */
export async function subscribePhone(slug: string, publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY): Promise<boolean> {
  if (!publicKey || !pushSupported()) return false;
  try {
    const registration = await navigator.serviceWorker.register('/kitchen-sw.js');
    await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    const subscription =
      existing ??
      (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) as BufferSource }));
    const response = await fetch(`/api/shops/${encodeURIComponent(slug)}/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(subscription.toJSON()),
    });
    return response.ok;
  } catch {
    return false;
  }
}
