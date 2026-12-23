import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Protected from './components/Protected';
import ErrorBoundary from './components/ErrorBoundary';
import Toasts from './components/ui/Toasts';
import { Loading } from './components/ui';

// Each page is downloaded when it is first opened
const LandingPage = lazy(() => import('./pages/LandingPage'));
const Aboutus = lazy(() => import('./pages/Aboutus'));
const Contactus = lazy(() => import('./pages/Contactus'));
const Signin = lazy(() => import('./pages/Signin'));
const Signup = lazy(() => import('./pages/Signup'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ForgotPasswordVerify = lazy(() => import('./pages/ForgotPasswordVerify'));
const NotFound = lazy(() => import('./pages/NotFound'));

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Assessment = lazy(() => import('./pages/Assessment'));
const Fitness = lazy(() => import('./pages/Fitness'));
const FitnessCalculations = lazy(() => import('./pages/FitnessCalculations'));
const Nutrition = lazy(() => import('./pages/Nutrition'));
const Community = lazy(() => import('./pages/Community'));
const Challenges = lazy(() => import('./pages/GamificationSimplified'));
const Goals = lazy(() => import('./pages/Goals'));

const Users = lazy(() => import('./pages/admin/Users'));
const CommunityAbuse = lazy(() => import('./pages/admin/CommunityAbuse'));
const HighRiskMonitoring = lazy(() => import('./pages/admin/HighRiskMonitoring'));
const ContentManagement = lazy(() => import('./pages/admin/ContentManagement'));
const ContentAdminManagement = lazy(() => import('./pages/admin/ContentAdminManagement'));

export default function App() {
  return (
    <ErrorBoundary>
    <BrowserRouter>
      <Toasts>
        <Suspense fallback={<div className="mx-auto max-w-lg p-8"><Loading label="Opening EquiLife" /></div>}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/aboutus" element={<Aboutus />} />
            <Route path="/contactus" element={<Contactus />} />
            <Route path="/signin" element={<Signin />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/forgot-password/verify-otp" element={<ForgotPasswordVerify />} />

            <Route element={<Protected area="user" />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/dashboard/assessment" element={<Assessment />} />
              <Route path="/dashboard/fitness" element={<Fitness />} />
              <Route path="/fitness/calculations" element={<FitnessCalculations />} />
              <Route path="/dashboard/nutrition" element={<Nutrition />} />
              <Route path="/dashboard/community" element={<Community />} />
              <Route path="/dashboard/gamification" element={<Challenges />} />
              <Route path="/dashboard/goals" element={<Goals />} />
            </Route>
            <Route path="/dashboard/goals/:goalId" element={<Navigate to="/dashboard/goals" replace />} />
            <Route path="/goals/:goalId" element={<Navigate to="/dashboard/goals" replace />} />

            <Route element={<Protected area="admin" />}>
              <Route path="/admin/users" element={<Users />} />
              <Route path="/admin/community-abuse" element={<CommunityAbuse />} />
            </Route>
            <Route element={<Protected area="super" />}>
              <Route path="/admin/high-risk-monitoring" element={<HighRiskMonitoring />} />
              <Route path="/admin/content-management" element={<ContentManagement />} />
              <Route path="/admin/content-admin-management" element={<ContentAdminManagement />} />
            </Route>
            <Route path="/admin" element={<Navigate to="/admin/users" replace />} />
            <Route path="/admin/dashboard" element={<Navigate to="/admin/users" replace />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Toasts>
    </BrowserRouter>
    </ErrorBoundary>
  );
}
