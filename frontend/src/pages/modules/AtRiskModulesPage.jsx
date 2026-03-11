//src/pages/modules/AtRiskModulesPage.jsx
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getAtRiskModules } from "../../api/modules.api";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingState from "../../components/common/LoadingState";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";

function normalizeList(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.modules)) return response.modules;
  if (Array.isArray(response?.data)) return response.data;
  return [];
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

function getRiskReasons(value) {
  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }

  if (typeof value === "string" && value.trim()) {
    return [value.trim()];
  }

  return [];
}

export default function AtRiskModulesPage() {
  const [modules, setModules] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadAtRiskModules() {
      try {
        setIsLoading(true);
        setErrorMessage("");

        const response = await getAtRiskModules();

        if (!isMounted) return;
        setModules(normalizeList(response));
      } catch (error) {
        if (!isMounted) return;

        setErrorMessage(
          error?.data?.message ||
            error?.message ||
            "Failed to load at-risk modules."
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadAtRiskModules();

    return () => {
      isMounted = false;
    };
  }, []);

  const sortedModules = useMemo(() => {
    const priority = {
      URGENT: 2,
      SERVICE_DUE: 1,
    };

    return [...modules].sort((a, b) => {
      const statusDiff = (priority[b.status] || 0) - (priority[a.status] || 0);
      if (statusDiff !== 0) return statusDiff;

      const aTime = new Date(
        a.latest_maintenance_checked_at || a.last_checked_at || 0
      ).getTime();
      const bTime = new Date(
        b.latest_maintenance_checked_at || b.last_checked_at || 0
      ).getTime();

      return bTime - aTime;
    });
  }, [modules]);

  if (isLoading) {
    return <LoadingState message="Loading at-risk modules..." />;
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} />;
  }

  return (
    <div className="at-risk-page">
      <div className="page-header">
        <div>
          <h1>At-Risk Modules</h1>
          <p>
            Modules that currently require attention based on backend risk
            logic.
          </p>
        </div>
      </div>

      {sortedModules.length === 0 ? (
        <EmptyState title="No at-risk modules found." />
      ) : (
        <div className="dashboard-panel">
          <div className="dashboard-panel__header">
            <div>
              <h2>Risk Overview</h2>
              <p>{sortedModules.length} modules need review.</p>
            </div>
          </div>

          <div className="dashboard-table-wrap">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Module Code</th>
                  <th>Name</th>
                  <th>Location</th>
                  <th>Last Checked</th>
                  <th>Error Count</th>
                  <th>Risk Reasons</th>
                  <th>Latest Maintenance</th>
                  <th>Current Status</th>
                </tr>
              </thead>

              <tbody>
                {sortedModules.map((module) => {
                  const riskReasons = getRiskReasons(module.risk_reasons);

                  return (
                    <tr key={module.id}>
                      <td>{module.module_code || "—"}</td>

                      <td>
                        <div className="table-primary-cell">
                          <Link to={`/modules/${module.id}`} className="table-link">
                            {module.name || "Unnamed module"}
                          </Link>
                        </div>
                      </td>

                      <td>{module.location || "—"}</td>

                      <td>
                        {formatDateTime(
                          module.latest_maintenance_checked_at ||
                            module.last_checked_at
                        )}
                      </td>

                      <td>{module.error_count ?? 0}</td>

                      <td>
                        {riskReasons.length > 0 ? (
                          <div className="risk-reasons-list">
                            {riskReasons.map((reason, index) => (
                              <span key={`${module.id}-reason-${index}`} className="risk-reason-chip">
                                {reason}
                              </span>
                            ))}
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>

                      <td>
                        <StatusBadge
                          status={module.latest_maintenance_status || "UNKNOWN"}
                        />
                      </td>

                      <td>
                        <StatusBadge status={module.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}