//src/routes/AppRoutes.jsx
import { Route, Routes } from "react-router-dom";

import ProtectedRoute from "../components/common/ProtectedRoute";
import PublicOnlyRoute from "../components/common/PublicOnlyRoute";
import RequireRole from "../components/common/RequireRole";

import AuthLayout from "../layouts/AuthLayout";
import DashboardLayout from "../layouts/DashboardLayout";

import LoginPage from "../pages/auth/LoginPage";
import ForgotPasswordPage from "../pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "../pages/auth/ResetPasswordPage";

import DashboardPage from "../pages/dashboard/DashboardPage";
import ModulesPage from "../pages/modules/ModulesPage";
import ModuleDetailPage from "../pages/modules/ModuleDetailPage";
import AtRiskModulesPage from "../pages/modules/AtRiskModulesPage";
import MaintenanceFeedPage from "../pages/maintenance/MaintenanceFeedPage";
import CreateModulePage from "../pages/modules/CreateModulePage";
import EditModulePage from "../pages/modules/EditModulePage";
import NotFoundPage from "../pages/NotFoundPage";

import { ROLES } from "../utils/constants";

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/modules" element={<ModulesPage />} />
          <Route path="/modules/:id" element={<ModuleDetailPage />} />
          <Route path="/modules/at-risk" element={<AtRiskModulesPage />} />
          <Route path="/maintenance-feed" element={<MaintenanceFeedPage />} />

          <Route element={<RequireRole allowedRoles={[ROLES.MANAGER]} />}>
            <Route path="/modules/new" element={<CreateModulePage />} />
            <Route path="/modules/:id/edit" element={<EditModulePage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}