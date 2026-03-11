//src/pages/dashboard/DashboardPage.jsx
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getModules } from "../../api/modules.api";
import { getMaintenanceLogs } from "../../api/maintenance.api";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingState from "../../components/common/LoadingState";
import ErrorState from "../../components/common/ErrorState";
import EmptyState from "../../components/common/EmptyState";

function normalizeList(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.modules)) return response.modules;
  if (Array.isArray(response?.data)) return response.data;
  return [];
}

function getDateValue(value) {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function formatDateTime(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getModuleDisplayName(module) {
  if (!module) return "Unknown module";
  return module.name || module.module_name || module.module_code || "Unknown module";
}

function getLocationLabel(module) {
  if (!module) return "—";
  return module.location || module.building_name || "—";
}

function getLogTimestamp(log) {
  return (
    log.checked_at ||
    log.created_at ||
    log.logged_at ||
    log.updated_at ||
    null
  );
}

function getMaintenanceStatus(log) {
  return (
    log.maintenance_status ||
    log.status ||
    log.latest_maintenance_status ||
    "UNKNOWN"
  );
}

export default function DashboardPage() {
  const [modules, setModules] = useState([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadDashboard() {
      try {
        setIsLoading(true);
        setErrorMessage("");

        const [modulesResponse, logsResponse] = await Promise.all([
          getModules(),
          getMaintenanceLogs(),
        ]);

        if (!isMounted) return;

        setModules(normalizeList(modulesResponse));
        setMaintenanceLogs(normalizeList(logsResponse));
      } catch (error) {
        if (!isMounted) return;

        setErrorMessage(
          error?.data?.message ||
            error?.message ||
            "Failed to load dashboard data."
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  const moduleMap = useMemo(() => {
    const map = new Map();

    modules.forEach((module) => {
      if (module?.id) {
        map.set(module.id, module);
      }
    });

    return map;
  }, [modules]);

  const stats = useMemo(() => {
    const total = modules.length;
    const healthy = modules.filter((item) => item.status === "HEALTHY").length;
    const serviceDue = modules.filter(
      (item) => item.status === "SERVICE_DUE"
    ).length;
    const urgent = modules.filter((item) => item.status === "URGENT").length;

    return { total, healthy, serviceDue, urgent };
  }, [modules]);

  const recentAtRiskModules = useMemo(() => {
    return [...modules]
      .filter(
        (item) =>
          item.status === "SERVICE_DUE" || item.status === "URGENT"
      )
      .sort((a, b) => {
        const statusPriority = { URGENT: 2, SERVICE_DUE: 1 };
        const statusDiff =
          (statusPriority[b.status] || 0) - (statusPriority[a.status] || 0);

        if (statusDiff !== 0) return statusDiff;

        const aDate =
          getDateValue(a.latest_maintenance_checked_at) ||
          getDateValue(a.last_checked_at);
        const bDate =
          getDateValue(b.latest_maintenance_checked_at) ||
          getDateValue(b.last_checked_at);

        return bDate - aDate;
      })
      .slice(0, 6);
  }, [modules]);

  const recentMaintenance = useMemo(() => {
    return [...maintenanceLogs]
      .sort((a, b) => getDateValue(getLogTimestamp(b)) - getDateValue(getLogTimestamp(a)))
      .slice(0, 6);
  }, [maintenanceLogs]);

  if (isLoading) {
    return <LoadingState message="Loading dashboard..." />;
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} />;
  }

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Overview of module health, risk, and recent maintenance activity.</p>
        </div>
      </div>

      <section className="dashboard-stats-grid">
        <article className="dashboard-stat-card">
          <span className="dashboard-stat-card__label">Total Modules</span>
          <strong className="dashboard-stat-card__value">{stats.total}</strong>
        </article>

        <article className="dashboard-stat-card">
          <span className="dashboard-stat-card__label">Healthy</span>
          <strong className="dashboard-stat-card__value">{stats.healthy}</strong>
        </article>

        <article className="dashboard-stat-card">
          <span className="dashboard-stat-card__label">Service Due</span>
          <strong className="dashboard-stat-card__value">{stats.serviceDue}</strong>
        </article>

        <article className="dashboard-stat-card">
          <span className="dashboard-stat-card__label">Urgent</span>
          <strong className="dashboard-stat-card__value">{stats.urgent}</strong>
        </article>
      </section>

      <div className="dashboard-sections-grid">
        <section className="dashboard-panel">
          <div className="dashboard-panel__header">
            <div>
              <h2>Recent At-Risk Modules</h2>
              <p>Modules currently marked as service due or urgent.</p>
            </div>
            <Link to="/modules/at-risk" className="text-link">
              View all
            </Link>
          </div>

          {recentAtRiskModules.length === 0 ? (
            <EmptyState title="No at-risk modules found." />
          ) : (
            <div className="dashboard-table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Module</th>
                    <th>Location</th>
                    <th>Last Checked</th>
                    <th>Error Count</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAtRiskModules.map((module) => (
                    <tr key={module.id}>
                      <td>
                        <div className="table-primary-cell">
                          <Link to={`/modules/${module.id}`} className="table-link">
                            {getModuleDisplayName(module)}
                          </Link>
                          <span className="table-muted-text">
                            {module.module_code || "—"}
                          </span>
                        </div>
                      </td>
                      <td>{getLocationLabel(module)}</td>
                      <td>
                        {formatDateTime(
                          module.latest_maintenance_checked_at || module.last_checked_at
                        )}
                      </td>
                      <td>{module.error_count ?? 0}</td>
                      <td>
                        <StatusBadge status={module.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="dashboard-panel">
          <div className="dashboard-panel__header">
            <div>
              <h2>Recent Maintenance</h2>
              <p>Latest operational checks and maintenance activity.</p>
            </div>
            <Link to="/maintenance-feed" className="text-link">
              View feed
            </Link>
          </div>

          {recentMaintenance.length === 0 ? (
            <EmptyState title="No maintenance activity found." />
          ) : (
            <div className="maintenance-preview-list">
              {recentMaintenance.map((log) => {
                const relatedModule =
                  moduleMap.get(log.module_id) || log.module || null;

                return (
                  <article key={log.id} className="maintenance-preview-item">
                    <div className="maintenance-preview-item__top">
                      <div>
                        <h3>{getModuleDisplayName(relatedModule)}</h3>
                        <p className="table-muted-text">
                          {relatedModule?.module_code || "—"} •{" "}
                          {getLocationLabel(relatedModule)}
                        </p>
                      </div>

                      <StatusBadge status={getMaintenanceStatus(log)} />
                    </div>

                    <p className="maintenance-preview-item__meta">
                      Checked: {formatDateTime(getLogTimestamp(log))}
                    </p>

                    <p className="maintenance-preview-item__content">
                      {log.raw_log || "No raw log available."}
                    </p>

                    {log.ai_summary ? (
                      <div className="maintenance-preview-item__ai">
                        <strong>AI Summary:</strong>
                        <p>{log.ai_summary}</p>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}