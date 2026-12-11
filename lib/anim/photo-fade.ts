/**
 * Photo fade-in support (see `img[data-fade]` in app/globals.css).
 *
 * PHOTO_FADE_SCRIPT runs in <head> before the page draws: it marks <html> with `data-motion`
 * (so photos may start hidden) and marks each `img[data-fade]` with `data-loaded` the moment it
 * loads or fails. It works before React starts, so slow phones never wait on JavaScript to see
 * photos. Without the script nothing is hidden.
 */
export const PHOTO_FADE_SCRIPT = `(function(){try{var d=document;d.documentElement.setAttribute('data-motion','');function m(e){var t=e.target;if(t&&t.tagName==='IMG'&&t.hasAttribute('data-fade'))t.setAttribute('data-loaded','')}d.addEventListener('load',m,true);d.addEventListener('error',m,true)}catch(e){}})();`;

/**
 * Ref callback for a fading photo: a photo that finished loading before it was attached to the
 * page (e.g. from the browser cache) never reaches the listener above, so mark it here.
 */
export function markIfLoaded(img: HTMLImageElement | null): void {
  if (img && img.complete) img.setAttribute('data-loaded', '');
}
