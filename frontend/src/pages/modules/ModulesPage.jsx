//src/pages/modules/ModulesPage.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getModules } from "../../api/modules.api";
import { useAuth } from "../../hooks/useAuth";
import { ROLES } from "../../utils/constants";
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

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function ModulesPage() {
  const { user } = useAuth();

  const [modules, setModules] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadModules() {
      try {
        setIsLoading(true);
        setErrorMessage("");

        const response = await getModules();

        if (!isMounted) return;
        setModules(normalizeList(response));
      } catch (error) {
        if (!isMounted) return;
        setErrorMessage(
          error?.data?.message || error?.message || "Failed to load modules."
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadModules();

    return () => {
      isMounted = false;
    };
  }, []);

  if (isLoading) {
    return <LoadingState message="Loading modules..." />;
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} />;
  }

  return (
    <div className="modules-page">
      <div className="page-header">
        <div>
          <h1>Modules</h1>
          <p>View operational module status and open details.</p>
        </div>

        {user?.role === ROLES.MANAGER ? (
          <Link to="/modules/new" className="primary-btn">
            Create Module
          </Link>
        ) : null}
      </div>

      {modules.length === 0 ? (
        <EmptyState title="No modules found." />
      ) : (
        <div className="dashboard-table-wrap">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Location</th>
                <th>Last Checked</th>
                <th>Error Count</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {modules.map((module) => (
                <tr key={module.id}>
                  <td>{module.module_code || "—"}</td>
                  <td>{module.name || "—"}</td>
                  <td>{module.location || "—"}</td>
                  <td>{formatDateTime(module.last_checked_at)}</td>
                  <td>{module.error_count ?? 0}</td>
                  <td>
                    <StatusBadge status={module.status} />
                  </td>
                  <td>
                    <div className="table-actions">
                      <Link to={`/modules/${module.id}`} className="text-link">
                        View
                      </Link>

                      {user?.role === ROLES.MANAGER ? (
                        <Link
                          to={`/modules/${module.id}/edit`}
                          className="text-link"
                        >
                          Edit
                        </Link>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}