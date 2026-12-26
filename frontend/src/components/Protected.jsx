import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { endSession, getToken } from '../lib/session';
import { homeFor, isAdmin, isSuperAdmin } from '../lib/roles';
import { loadProfile } from '../store/userSlice';
import Layout from './Layout';
import { Button, ErrorState, Loading } from './ui';

const ALLOWED = { user: (role) => !isAdmin(role), admin: isAdmin, super: isSuperAdmin };

/** Pages for signed-in people. The server checks every request too; this only picks the right screen. */
export default function Protected({ area }) {
  const dispatch = useDispatch();
  const location = useLocation();
  const { profile, error } = useSelector((s) => s.user);
  const signedIn = Boolean(getToken());

  useEffect(() => {
    if (signedIn && !profile) dispatch(loadProfile());
  }, [dispatch, signedIn, profile]);

  if (!signedIn) return <Navigate to={`/signin?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (!profile) {
    return (
      <div className="mx-auto max-w-lg p-8">
        {error ? (
          <>
            <h1 className="title mb-4">EquiLife could not open</h1>
            <ErrorState error={error} onRetry={() => dispatch(loadProfile())} />
            <Button kind="quiet" className="mt-4" onClick={() => { endSession(); window.location.assign('/signin'); }}>Sign out</Button>
          </>
        ) : <Loading label="Opening EquiLife" />}
      </div>
    );
  }
  if (!ALLOWED[area](profile.role)) return <Navigate to={homeFor(profile.role)} replace />;
  return <Layout><Outlet /></Layout>;
}
