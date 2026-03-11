//src/components/common/RequireRole.jsx

import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import LoadingState from "./LoadingState";

export default function RequireRole({ allowedRoles = [] }) {
  const { user, isBootstrapping, isAuthenticated } = useAuth();

  if (isBootstrapping) {
    return <LoadingState message="Checking access..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

