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

/**
 * This browser's alert subscription address, then the subscription is turned off here, so a
 * phone that logs out stops showing the shop's orders (security audit, findings 22 and 23).
 * Returns the address (for the server to forget it), or null when there was none.
 */
export async function unsubscribePhone(): Promise<string | null> {
  if (!pushSupported()) return null;
  try {
    const registration = await navigator.serviceWorker.getRegistration('/kitchen-sw.js');
    const subscription = await registration?.pushManager.getSubscription();
    if (!subscription) return null;
    const endpoint = subscription.endpoint;
    await subscription.unsubscribe().catch(() => false);
    return endpoint;
  } catch {
    return null;
  }
}

/**
 * Logs out with a POST (a link from another site can no longer log a baker out, finding 35),
 * turning this phone's order alerts off first.
 */
export async function logOut(): Promise<void> {
  const endpoint = await unsubscribePhone();
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = '/logout';
  if (endpoint) {
    const field = document.createElement('input');
    field.type = 'hidden';
    field.name = 'endpoint';
    field.value = endpoint;
    form.appendChild(field);
  }
  document.body.appendChild(form);
  form.submit();
}
