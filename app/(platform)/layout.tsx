import './warm.css';

/**
 * Shared warm bakery look for the landing page, explore directory, designs, sign-up, login, report
 * and legal pages (see DESIGN.md, "Landing page"). The faces (soft Fraunces, Nunito, Caveat) are
 * served from app/fonts (see app/fonts/fonts.css); `data-landing` turns on the round buttons and gentle motion everywhere.
 */
export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-platform data-landing className="min-h-screen bg-bk-cream font-cosy text-bk-ink">
      {children}
    </div>
  );
}
