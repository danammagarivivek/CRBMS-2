import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

// We'll create these components next
const AuthLayout = React.lazy(() => import('@/layouts/AuthLayout').then(m => ({ default: m.AuthLayout })));
const DashboardLayout = React.lazy(() => import('@/layouts/DashboardLayout').then(m => ({ default: m.DashboardLayout })));

const LoginPage = React.lazy(() => import('@/pages/auth/LoginPage').then(m => ({ default: m.LoginPage })));
const RegisterPage = React.lazy(() => import('@/pages/auth/RegisterPage').then(m => ({ default: m.RegisterPage })));
const DashboardPage = React.lazy(() => import('@/pages/dashboard/DashboardPage').then(m => ({ default: m.DashboardPage })));
const ResourcesPage = React.lazy(() => import('@/pages/resources/ResourcesPage').then(m => ({ default: m.ResourcesPage })));
const ResourceDetailsPage = React.lazy(() => import('@/pages/resources/ResourceDetailsPage').then(m => ({ default: m.ResourceDetailsPage })));
const BookingCalendarPage = React.lazy(() => import('@/pages/bookings/BookingCalendarPage').then(m => ({ default: m.BookingCalendarPage })));
const ApprovalsPage = React.lazy(() => import('@/pages/approvals/ApprovalsPage').then(m => ({ default: m.ApprovalsPage })));
const MaintenancePage = React.lazy(() => import('@/pages/maintenance/MaintenancePage').then(m => ({ default: m.MaintenancePage })));
const AnalyticsPage = React.lazy(() => import('@/pages/analytics/AnalyticsPage').then(m => ({ default: m.AnalyticsPage })));
const UserManagementPage = React.lazy(() => import('@/pages/admin/UserManagementPage').then(m => ({ default: m.UserManagementPage })));
const ResourceManagementPage = React.lazy(() => import('@/pages/admin/ResourceManagementPage').then(m => ({ default: m.ResourceManagementPage })));

const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <Router>
      <React.Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>}>
        <Routes>
          {/* Public / Auth Routes */}
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* Protected Routes */}
          <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/resources" element={<ResourcesPage />} />
            <Route path="/resources/:id" element={<ResourceDetailsPage />} />
            <Route path="/booking-calendar" element={<BookingCalendarPage />} />
            <Route path="/approvals" element={<ProtectedRoute allowedRoles={['ADMIN', 'RESOURCE_MANAGER']}><ApprovalsPage /></ProtectedRoute>} />
            <Route path="/maintenance" element={<ProtectedRoute allowedRoles={['ADMIN', 'RESOURCE_MANAGER']}><MaintenancePage /></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute allowedRoles={['ADMIN', 'RESOURCE_MANAGER']}><AnalyticsPage /></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute allowedRoles={['ADMIN']}><UserManagementPage /></ProtectedRoute>} />
            <Route path="/admin/resources" element={<ProtectedRoute allowedRoles={['ADMIN', 'RESOURCE_MANAGER']}><ResourceManagementPage /></ProtectedRoute>} />
            {/* Redirect / to dashboard */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </React.Suspense>
    </Router>
  );
};
