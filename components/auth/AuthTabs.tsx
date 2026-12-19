import Link from 'next/link';
import './auth-tabs.css';

const tab =
  'relative z-[1] rounded-full px-5 py-2.5 text-center text-[15px] font-extrabold transition-colors duration-300';

/**
 * "Log in" and "Start free" as two tabs on a pill. The honey highlight slides across to the page
 * just opened, so both pages feel like one door with two sides.
 */
export function AuthTabs({ active }: { active: 'login' | 'signup' }) {
  return (
    <nav
      aria-label="Log in or start a shop"
      className="auth-tabs relative inline-grid grid-cols-2 rounded-full bg-white p-1.5 shadow-[0_10px_24px_-16px_rgba(59,34,24,0.5)]"
    >
      <span aria-hidden="true" className="auth-tabs-pill" data-side={active} />
      <Link
        href="/login"
        aria-current={active === 'login' ? 'page' : undefined}
        className={`${tab} ${active === 'login' ? 'text-bk-ink' : 'text-bk-cocoa'}`}
      >
        Log in
      </Link>
      <Link
        href="/signup"
        aria-current={active === 'signup' ? 'page' : undefined}
        className={`${tab} ${active === 'signup' ? 'text-bk-ink' : 'text-bk-cocoa'}`}
      >
        Start free
      </Link>
    </nav>
  );
}
