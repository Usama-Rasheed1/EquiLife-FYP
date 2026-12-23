import { useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { getToken } from '../../lib/session';
import { ButtonLink } from '../ui';
import { CONTACT } from './content';

const LINKS = [['/', 'Home'], ['/aboutus', 'About'], ['/contactus', 'Contact']];

/** The frame around the pages anyone can read. */
export default function PublicLayout({ title, children }) {
  const { pathname } = useLocation();
  const signedIn = Boolean(getToken());
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <title>{title}</title>
      <a href="#main" className="btn btn-primary fixed left-4 top-2 z-50 -translate-y-20 focus:translate-y-0">Skip to content</a>
      <header className="bg-sky-soft">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2 rounded-control text-2xl font-bold">
            <img src="/img/logo.webp" alt="" className="h-10 w-auto" /> EquiLife
          </Link>
          <nav aria-label="Main" className="order-last flex w-full gap-1 sm:order-none sm:ml-auto sm:w-auto">
            {LINKS.map(([to, label]) => (
              <NavLink key={to} to={to} end className={({ isActive }) => `inline-flex min-h-11 items-center rounded-control px-3 ${isActive ? 'font-bold underline decoration-2 underline-offset-8' : 'hover:underline'}`}>{label}</NavLink>
            ))}
          </nav>
          {signedIn ? <ButtonLink to="/dashboard" small>Open EquiLife</ButtonLink> : <ButtonLink to="/signin" kind="secondary" small>Sign in</ButtonLink>}
        </div>
      </header>

      <main id="main" tabIndex={-1} className="flex-1 outline-none">{children}</main>

      <footer className="on-dark bg-ink text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
          <div>
            <p className="text-xl font-bold">EquiLife</p>
            <p className="mt-2 max-w-xs text-sky-soft">Check in on your mind, your body and what you eat, in one place.</p>
          </div>
          <nav aria-label="Footer">
            <ul className="space-y-1">
              {LINKS.map(([to, label]) => <li key={to}><Link to={to} className="inline-block py-1 underline underline-offset-4">{label}</Link></li>)}
            </ul>
          </nav>
          <address className="space-y-1 not-italic">
            <p><a className="inline-block py-1 underline underline-offset-4" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>
            <p>{CONTACT.phone}</p>
            <p className="text-sky-soft">{CONTACT.address}</p>
          </address>
        </div>
        <p className="mx-auto max-w-6xl border-t border-white/25 px-4 py-5 text-sm text-sky-soft sm:px-6">
          EquiLife helps you keep track. It does not diagnose, and it is not an emergency service. © {new Date().getFullYear()} EquiLife
        </p>
      </footer>
    </div>
  );
}
