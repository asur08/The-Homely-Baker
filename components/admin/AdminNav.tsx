/** The links between the admin pages. Rendered only after the admin check passed. */
export function AdminNav({ current }: { current: 'dashboard' | 'fssai' }) {
  const link = (href: string, label: string, here: boolean) => (
    <a
      href={href}
      aria-current={here ? 'page' : undefined}
      className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold ${
        here ? 'bg-bk-ink text-white' : 'border border-bk-ink/20 bg-white'
      }`}
    >
      {label}
    </a>
  );
  return (
    <nav aria-label="Admin pages" className="flex flex-wrap gap-2">
      {link('/admin', 'Dashboard', current === 'dashboard')}
      {link('/admin/fssai', 'FSSAI checks', current === 'fssai')}
    </nav>
  );
}
