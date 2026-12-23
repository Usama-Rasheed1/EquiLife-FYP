import { Suspense, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Apple, ClipboardList, Dumbbell, Flag, House, LogOut, Menu, MessageCircle, MessageSquareWarning, Settings, ShieldCheck, Trophy, Users, X } from 'lucide-react';
import { endSession } from '../lib/session';
import { homeFor, isAdmin, isSuperAdmin } from '../lib/roles';
import Notifications from './Notifications';
import ProfileSettingsModal from './ProfileSettingsModal';
import { Avatar, IconButton, Loading } from './ui';

const USER_PAGES = [
  { to: '/dashboard', label: 'Home', icon: House, end: true },
  { to: '/dashboard/assessment', label: 'Mind', icon: ClipboardList },
  { to: '/dashboard/fitness', label: 'Fitness', icon: Dumbbell },
  { to: '/dashboard/nutrition', label: 'Food', icon: Apple },
  { to: '/dashboard/community', label: 'Community', icon: MessageCircle },
  { to: '/dashboard/goals', label: 'Goals', icon: Flag },
  { to: '/dashboard/gamification', label: 'Challenges', icon: Trophy },
];
const ADMIN_PAGES = [
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/community-abuse', label: 'Reported messages', icon: MessageSquareWarning },
];
const SUPER_PAGES = [...ADMIN_PAGES, { to: '/admin/content-admin-management', label: 'Admins', icon: ShieldCheck }];
const pagesFor = (role) => (isSuperAdmin(role) ? SUPER_PAGES : isAdmin(role) ? ADMIN_PAGES : USER_PAGES);

const Brand = ({ to }) => (
  <Link to={to} className="flex items-center gap-2 rounded-control text-xl font-bold">
    <img src="/img/logo.webp" alt="" className="h-9 w-auto" />
    EquiLife
  </Link>
);

const SideLink = ({ page: { to, label, icon: Icon, end } }) => (
  <NavLink to={to} end={end} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-control px-3 ${isActive ? 'bg-sky-soft font-bold text-action-strong' : 'text-ink-soft hover:bg-page'}`}>
    <Icon size={20} aria-hidden="true" /> {label}
  </NavLink>
);

const SideButton = ({ icon: Icon, children, ...rest }) => (
  <button type="button" className="flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-left text-ink-soft hover:bg-page" {...rest}>
    <Icon size={20} aria-hidden="true" /> {children}
  </button>
);

/** The frame around every signed-in page: a side menu on wide screens, a bar at the bottom on phones. */
export default function Layout({ children }) {
  const profile = useSelector((s) => s.user.profile);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const menuRef = useRef(null);
  const mainRef = useRef(null);
  const firstPage = useRef(true);
  const role = profile?.role;
  const pages = pagesFor(role);

  // A new page starts at the top, and screen readers continue there
  useEffect(() => {
    setMenuOpen(false);
    if (firstPage.current) { firstPage.current = false; return; }
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const menu = menuRef.current;
    menu.showModal();
    return () => menu.close();
  }, [menuOpen]);

  const openSettings = () => { setMenuOpen(false); setSettingsOpen(true); };
  const signOut = () => { navigate('/'); endSession(); };

  const account = (
    <div className="border-t border-line pt-3">
      <div className="flex items-center gap-3 px-3 py-2">
        <Avatar name={profile?.fullName} src={profile?.profilePhoto} size="size-9" />
        <span className="min-w-0 truncate font-bold">{profile?.fullName || 'Your account'}</span>
      </div>
      <SideButton icon={Settings} onClick={openSettings}>Settings</SideButton>
      <SideButton icon={LogOut} onClick={signOut}>Sign out</SideButton>
    </div>
  );

  return (
    <div className="lg:pl-60">
      <a href="#main" className="btn btn-primary fixed left-4 top-2 z-50 -translate-y-20 focus:translate-y-0">Skip to content</a>

      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col overflow-y-auto border-r border-line bg-surface p-4 lg:flex">
        <div className="mb-6 flex items-center justify-between">
          <Brand to={homeFor(role)} />
          {!isAdmin(role) && <Notifications align="left" onOpenSettings={openSettings} />}
        </div>
        <nav aria-label="Main" className="flex-1 space-y-1">{pages.map((p) => <SideLink key={p.to} page={p} />)}</nav>
        {account}
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
        <Brand to={homeFor(role)} />
        <div className="flex">
          {!isAdmin(role) && <Notifications align="right" onOpenSettings={openSettings} />}
          <IconButton label="Open menu" onClick={() => setMenuOpen(true)}><Menu size={22} /></IconButton>
        </div>
      </header>

      {menuOpen && (
        <dialog
          ref={menuRef}
          aria-label="Menu"
          className="m-0 ml-auto h-dvh max-h-none w-72 max-w-[85vw] bg-surface p-4 shadow-float"
          onCancel={(e) => { e.preventDefault(); setMenuOpen(false); }}
          onMouseDown={(e) => { if (e.target === menuRef.current) setMenuOpen(false); }}
        >
          <div className="flex min-h-full flex-col">
            <div className="mb-3 flex justify-end"><IconButton label="Close menu" onClick={() => setMenuOpen(false)}><X size={22} /></IconButton></div>
            <nav aria-label="All pages" className="flex-1 space-y-1">{pages.map((p) => <SideLink key={p.to} page={p} />)}</nav>
            {account}
          </div>
        </dialog>
      )}

      <main id="main" ref={mainRef} tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-24 pt-6 outline-none sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">
        <Suspense fallback={<Loading label="Opening page" />}>{children}</Suspense>
      </main>

      {!isAdmin(role) && (
        <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
          {USER_PAGES.slice(0, 5).map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex h-16 flex-col items-center justify-center gap-1 text-xs -outline-offset-2 ${isActive ? 'font-bold text-action-strong' : 'text-ink-soft'}`}>
              {({ isActive }) => (<><span className={`rounded-full px-3 py-0.5 ${isActive ? 'bg-sky-soft' : ''}`}><Icon size={20} aria-hidden="true" /></span>{label}</>)}
            </NavLink>
          ))}
        </nav>
      )}

      <ProfileSettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
