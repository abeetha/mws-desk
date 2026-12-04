import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage } from '@/features/auth/LoginPage';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { RoleRouteGuard } from '@/features/auth/RoleGuard';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { CreateTicketPage } from '@/features/tickets/CreateTicketPage';
import { TicketDetailPage } from '@/features/tickets/TicketDetailPage';
import { TicketsListPage } from '@/features/tickets/TicketsListPage';
import { UsersManagementPage } from '@/features/users/UsersManagementPage';
import { AppShellLayout } from '@/layouts/AppShellLayout';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShellLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/tickets" element={<TicketsListPage />} />
          <Route path="/tickets/new" element={<CreateTicketPage />} />
          <Route path="/tickets/:id" element={<TicketDetailPage />} />
          <Route
            path="/users"
            element={
              <RoleRouteGuard allowedRoles={['TENANT_ADMIN']}>
                <UsersManagementPage />
              </RoleRouteGuard>
            }
          />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
