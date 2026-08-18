import { type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import logoSrc from '@assets/shr-logo.svg';

const navLinks = [
  { href: '/about', label: 'О нас' },
  { href: '/artists', label: 'Художники' },
  { href: '/news', label: 'Новости' },
  { href: '/contacts', label: 'Контакты' },
];

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 transition-opacity hover:opacity-80">
            <img src={logoSrc} alt="СХР Логотип" className="h-10 w-auto" />
            <div className="hidden sm:flex flex-col">
              <span className="font-serif text-sm leading-tight tracking-wide font-medium uppercase">
                Союз Художников России
              </span>
              <span className="text-xs text-muted-foreground">
                Ногинское отделение
              </span>
            </div>
          </Link>
          
          <nav className="flex items-center gap-6">
            {navLinks.map((link) => {
              const active = location.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-sm tracking-wide uppercase transition-colors hover:text-foreground ${
                    active ? 'text-foreground font-medium' : 'text-muted-foreground'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        {children}
      </main>

      <footer className="border-t border-border mt-auto">
        <div className="container mx-auto px-4 md:px-8 py-8 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} Ногинское отделение Союза Художников России.</p>
          <div className="flex gap-4">
            <Link href="/contacts" className="hover:text-foreground transition-colors">Контакты</Link>
            <span>•</span>
            <span>г. Ногинск</span>
          </div>
        </div>
      </footer>
    </div>
  );
}