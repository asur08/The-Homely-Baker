'use client';

/**
 * Last-resort page when the whole site frame fails to load. It brings its own <html> and plain
 * styles because the site's styles may be what failed.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#fff8ee', color: '#2b1d14' }}>
        <main style={{ maxWidth: 520, margin: '0 auto', padding: '96px 24px' }}>
          <h1 style={{ fontSize: 28, margin: '0 0 12px' }}>Something went wrong</h1>
          <p style={{ fontSize: 16, lineHeight: 1.6, margin: '0 0 20px' }}>
            The site didn’t load properly. Please try again in a moment.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{ minHeight: 44, padding: '10px 24px', borderRadius: 999, border: 0, background: '#2b1d14', color: '#fff8ee', fontSize: 15, fontWeight: 600 }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
