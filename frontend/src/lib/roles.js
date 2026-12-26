export const isSuperAdmin = (role) => role === 'super admin' || role === 'superadmin';
export const isAdmin = (role) => role === 'admin' || isSuperAdmin(role);
export const homeFor = (role) => (isAdmin(role) ? '/admin/users' : '/dashboard');

/** The page to open after signing in. Only pages of this site are accepted. */
export function afterSignIn(role, next) {
  const safe = /^\/(?![/\\])/.test(next || '');
  return safe && next.startsWith('/admin') === isAdmin(role) ? next : homeFor(role);
}
