//src/layouts/DashboardLayout.jsx

import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function DashboardLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <h2>Spatial Ops</h2>

        <nav className="sidebar-nav">
          <NavLink to="/" end>
            Dashboard
          </NavLink>

          <NavLink to="/modules" end>
            Modules
          </NavLink>

          <NavLink to="/modules/at-risk">
            At-Risk Modules
          </NavLink>

          <NavLink to="/maintenance-feed">
            Maintenance Feed
          </NavLink>
        </nav>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <strong>{user?.name || user?.email}</strong>
            <span> ({user?.role})</span>
          </div>

          <button onClick={logout}>Logout</button>
        </header>

        <section className="page-content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}