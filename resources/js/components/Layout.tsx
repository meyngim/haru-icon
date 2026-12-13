import { Link, usePage } from '@inertiajs/react';
import { Haruicon } from '@haruicon/react';
import type { ReactNode } from 'react';
import ThemeToggle from '@/components/ThemeToggle';

const nav = [
  { href: '/icons', label: 'Icons' },
  { href: '/pricing', label: 'Pricing' },
];

function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const { url } = usePage();
  const current = url === href || url.startsWith(`${href}/`) || url.startsWith(`${href}?`);
  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      className="rounded-lg px-1.5 py-1.5 text-sm whitespace-nowrap text-zinc-600 sm:px-2.5 hover:text-zinc-900 aria-[current=page]:font-medium aria-[current=page]:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 dark:aria-[current=page]:text-zinc-100"
    >
      {children}
    </Link>
  );
}

/**
 * full: an app-style page. The header spans the window, the page fills the screen height with no
 * footer, and the page itself does not scroll: it gives its own areas their own scroll.
 */
export default function Layout({ children, full = false }: { children: ReactNode; full?: boolean }) {
  const frame = full ? 'w-full px-5 sm:px-6' : 'container-page';
  return (
    <div className={full ? 'flex h-dvh flex-col overflow-hidden' : 'flex min-h-screen flex-col'}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:shadow dark:focus:bg-zinc-900"
      >
        Skip to content
      </a>

      <header className="shrink-0">
        <div className={`${frame} flex h-16 items-center justify-between gap-2`}>
          <Link href="/" className="haru-group flex items-center gap-1.5 rounded-lg font-semibold tracking-tight">
            <Haruicon name="star" size={22} trigger="group" />
            <span>Haruicon</span>
          </Link>

          <nav aria-label="Main" className="flex items-center gap-0.5 sm:gap-2">
            {nav.map((item) => (
              <NavLink key={item.href} href={item.href}>
                {item.label}
              </NavLink>
            ))}
            <span className="mx-1 hidden h-5 w-px bg-zinc-200 sm:block dark:bg-zinc-800" aria-hidden />
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main id="main" className={full ? 'min-h-0 flex-1' : 'flex-1'}>
        {children}
      </main>

      {full ? null : (
      <footer className="border-t border-zinc-200 dark:border-zinc-800">
        <div className={`${frame} flex flex-col gap-2 py-8 text-sm text-zinc-500 sm:flex-row sm:items-center sm:justify-between dark:text-zinc-400`}>
          <p>Haruicon. MIT code, CC0 artwork.</p>
          <p className="flex gap-4">
            <Link href="/icons" className="hover:text-zinc-900 dark:hover:text-zinc-100">
              Icons
            </Link>
            <Link href="/pricing" className="hover:text-zinc-900 dark:hover:text-zinc-100">
              Pricing
            </Link>
          </p>
        </div>
      </footer>
      )}
    </div>
  );
}
