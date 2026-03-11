
//src/pages/modules/ModuleDetailPage.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ROLES } from "../../utils/constants";
import { getModuleById } from "../../api/modules.api";
import { getMaintenanceLogs } from "../../api/maintenance.api";
import { getAiContentByMaintenanceLogId } from "../../api/aiContent.api";
import MaintenanceLogForm from "../../components/maintenance/MaintenanceLogForm";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingState from "../../components/common/LoadingState";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";

function normalizeModule(response) {
  if (response?.module && typeof response.module === "object") return response.module;
  if (response?.data && !Array.isArray(response.data)) return response.data;
  if (response && typeof response === "object" && !Array.isArray(response)) return response;
  return null;
}

function normalizeLogs(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.maintenance_logs)) return response.maintenance_logs;
  if (Array.isArray(response?.logs)) return response.logs;
  if (Array.isArray(response?.data)) return response.data;
  return [];
}

function normalizeAiResponse(response) {
  const source = response?.ai_content || response?.data || response || null;

  if (!source || typeof source !== "object") {
    return null;
  }

  return {
    summary:
      source.summary ||
      source.ai_summary ||
      source.content ||
      source.text ||
      "",
    label:
      source.label ||
      source.priority_label ||
      source.status_label ||
      "",
    hashtag:
      source.hashtag ||
      source.tag ||
      "",
  };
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

function getTimeValue(value) {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function getRiskReasons(value) {
  if (Array.isArray(value)) return value.filter(Boolean);

  if (typeof value === "string" && value.trim()) {
    return [value.trim()];
  }

  return [];
}

function getLogTimestamp(log) {
  return (
    log?.checked_at ||
    log?.created_at ||
    log?.logged_at ||
    log?.updated_at ||
    null
  );
}

function getMaintenanceStatus(log) {
  if (!log) return "UNKNOWN";

  return (
    log.maintenance_status ||
    log.status ||
    log.latest_maintenance_status ||
    "UNKNOWN"
  );
}

function getCheckedBy(log) {
  return (
    log?.checked_by_name ||
    log?.checked_by_email ||
    log?.created_by_name ||
    log?.created_by_email ||
    log?.user_name ||
    log?.user_email ||
    log?.technician_name ||
    log?.technician_email ||
    "—"
  );
}

function getRawLog(log) {
  return log?.raw_log || log?.notes || log?.description || "No raw log available.";
}

function getInlineAiSummary(log) {
  return log?.ai_summary || log?.summary || "";
}

export default function ModuleDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [moduleData, setModuleData] = useState(null);
  const [moduleLogs, setModuleLogs] = useState([]);
  const [aiByLogId, setAiByLogId] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const fetchedAiIdsRef = useRef(new Set());

  useEffect(() => {
    let isMounted = true;

    async function loadModuleDetail() {
      try {
        setIsLoading(true);
        setErrorMessage("");

        const [moduleResponse, logsResponse] = await Promise.all([
          getModuleById(id),
          getMaintenanceLogs(),
        ]);

        if (!isMounted) return;

        const moduleRecord = normalizeModule(moduleResponse);
        const allLogs = normalizeLogs(logsResponse);
        const filteredLogs = allLogs.filter((log) => String(log.module_id) === String(id));

        setModuleData(moduleRecord);
        setModuleLogs(filteredLogs);
      } catch (error) {
        if (!isMounted) return;

        setErrorMessage(
          error?.data?.message ||
            error?.message ||
            "Failed to load module details."
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadModuleDetail();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const sortedLogs = useMemo(() => {
    return [...moduleLogs].sort(
      (a, b) => getTimeValue(getLogTimestamp(b)) - getTimeValue(getLogTimestamp(a))
    );
  }, [moduleLogs]);

  const latestLog = useMemo(() => {
    return sortedLogs[0] || null;
  }, [sortedLogs]);

  const riskReasons = useMemo(() => {
    return getRiskReasons(moduleData?.risk_reasons);
  }, [moduleData]);

  useEffect(() => {
    let isCancelled = false;

    async function loadMissingAiContent() {
      const missingIds = sortedLogs
        .filter((log) => log?.id)
        .filter((log) => !getInlineAiSummary(log))
        .map((log) => log.id)
        .filter((logId) => !fetchedAiIdsRef.current.has(logId));

      if (missingIds.length === 0) return;

      missingIds.forEach((logId) => fetchedAiIdsRef.current.add(logId));

      const results = await Promise.allSettled(
        missingIds.map(async (logId) => {
          const response = await getAiContentByMaintenanceLogId(logId);
          return { logId, ai: normalizeAiResponse(response) };
        })
      );

      if (isCancelled) return;

      setAiByLogId((prev) => {
        const next = { ...prev };

        results.forEach((result, index) => {
          const logId = missingIds[index];

          if (result.status === "fulfilled" && result.value?.ai?.summary) {
            next[logId] = {
              status: "loaded",
              ...result.value.ai,
            };
          } else {
            next[logId] = {
              status: "missing",
              summary: "",
              label: "",
              hashtag: "",
            };
          }
        });

        return next;
      });
    }

    loadMissingAiContent();

    return () => {
      isCancelled = true;
    };
  }, [sortedLogs]);

  const latestAiSummary = latestLog
    ? getInlineAiSummary(latestLog) || aiByLogId[latestLog.id]?.summary || ""
    : "";

  if (isLoading) {
    return <LoadingState message="Loading module details..." />;
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} />;
  }

  if (!moduleData) {
    return <EmptyState title="Module not found." />;
  }

  return (
    <div className="module-detail-page">
      <div className="page-header">
        <div>
          <h1>{moduleData.name || "Unnamed Module"}</h1>
          <p>
            {moduleData.module_code || "—"} • {moduleData.location || "—"}
          </p>
        </div>

        <div className="page-header__actions">
          <StatusBadge status={moduleData.status || "UNKNOWN"} />

          {user?.role === ROLES.MANAGER ? (
            <Link to={`/modules/${moduleData.id}/edit`} className="primary-btn">
              Edit Module
            </Link>
          ) : null}
        </div>
      </div>

      <div className="module-detail-grid">
        <section className="dashboard-panel">
          <div className="dashboard-panel__header">
            <div>
              <h2>Module Information</h2>
              <p>Core module details and current backend-derived status.</p>
            </div>
          </div>

          <div className="details-grid">
            <div className="details-item">
              <span className="details-item__label">Module Code</span>
              <strong>{moduleData.module_code || "—"}</strong>
            </div>

            <div className="details-item">
              <span className="details-item__label">Name</span>
              <strong>{moduleData.name || "—"}</strong>
            </div>

            <div className="details-item">
              <span className="details-item__label">Location</span>
              <strong>{moduleData.location || "—"}</strong>
            </div>

            <div className="details-item">
              <span className="details-item__label">Current Status</span>
              <strong>
                <StatusBadge status={moduleData.status || "UNKNOWN"} />
              </strong>
            </div>

            <div className="details-item">
              <span className="details-item__label">Last Checked</span>
              <strong>{formatDateTime(moduleData.last_checked_at)}</strong>
            </div>

            <div className="details-item">
              <span className="details-item__label">Error Count</span>
              <strong>{moduleData.error_count ?? 0}</strong>
            </div>
          </div>
        </section>

        <section className="dashboard-panel">
          <div className="dashboard-panel__header">
            <div>
              <h2>Risk Reasons</h2>
              <p>Why this module is healthy or needs attention.</p>
            </div>
          </div>

          {riskReasons.length > 0 ? (
            <div className="risk-reasons-list">
              {riskReasons.map((reason, index) => (
                <span key={`${moduleData.id}-risk-${index}`} className="risk-reason-chip">
                  {reason}
                </span>
              ))}
            </div>
          ) : (
            <p className="table-muted-text">No active risk reasons.</p>
          )}
        </section>
      </div>

      <div className="module-detail-grid">
        <section className="dashboard-panel">
          <div className="dashboard-panel__header">
            <div>
              <h2>Latest Maintenance Context</h2>
              <p>Most recent maintenance-related information for this module.</p>
            </div>
          </div>

          <div className="details-grid">
            <div className="details-item">
              <span className="details-item__label">Latest Maintenance Status</span>
              <strong>
                <StatusBadge
                  status={moduleData.latest_maintenance_status || getMaintenanceStatus(latestLog)}
                />
              </strong>
            </div>

            <div className="details-item">
              <span className="details-item__label">Latest Checked At</span>
              <strong>
                {formatDateTime(
                  moduleData.latest_maintenance_checked_at || getLogTimestamp(latestLog)
                )}
              </strong>
            </div>

            <div className="details-item">
              <span className="details-item__label">Latest Fan RPM</span>
              <strong>{moduleData.latest_fan_rpm ?? latestLog?.fan_rpm ?? "—"}</strong>
            </div>

            <div className="details-item">
              <span className="details-item__label">Checked By</span>
              <strong>{latestLog ? getCheckedBy(latestLog) : "—"}</strong>
            </div>
          </div>

          <div className="module-latest-log">
            <h3>Latest Raw Log</h3>
            <p>{latestLog ? getRawLog(latestLog) : "No maintenance logs found yet."}</p>
          </div>
        </section>

        <section className="dashboard-panel">
          <div className="dashboard-panel__header">
            <div>
              <h2>Latest AI Output</h2>
              <p>Most recent AI-generated maintenance insight, if available.</p>
            </div>
          </div>

          {latestLog ? (
            latestAiSummary ? (
              <div className="module-ai-summary">
                <p>{latestAiSummary}</p>

                {(aiByLogId[latestLog.id]?.label || aiByLogId[latestLog.id]?.hashtag) && (
                  <div className="maintenance-feed-card__ai-meta">
                    {aiByLogId[latestLog.id]?.label ? (
                      <span className="maintenance-feed-card__ai-chip">
                        {aiByLogId[latestLog.id].label}
                      </span>
                    ) : null}

                    {aiByLogId[latestLog.id]?.hashtag ? (
                      <span className="maintenance-feed-card__ai-chip">
                        {aiByLogId[latestLog.id].hashtag}
                      </span>
                    ) : null}
                  </div>
                )}
              </div>
            ) : aiByLogId[latestLog.id]?.status === "missing" ? (
              <p className="table-muted-text">
                AI output is not available for the latest maintenance log.
              </p>
            ) : (
              <p className="table-muted-text">Checking for AI output...</p>
            )
          ) : (
            <p className="table-muted-text">No maintenance logs available yet.</p>
          )}
        </section>
      </div>

      <section className="dashboard-panel">
        <div className="dashboard-panel__header">
          <div>
            <h2>Create Maintenance Log</h2>
            <p>Record a new maintenance check for this module.</p>
          </div>
        </div>

        <MaintenanceLogForm
          defaultModuleId={moduleData.id}
          onSuccess={() => {
            window.location.reload();
          }}
        />
      </section>

      <section className="dashboard-panel">
        <div className="dashboard-panel__header">
          <div>
            <h2>Maintenance History</h2>
            <p>All maintenance logs for this module, newest first.</p>
          </div>
        </div>

        {sortedLogs.length === 0 ? (
          <EmptyState title="No maintenance history found for this module." />
        ) : (
          <div className="maintenance-feed-list">
            {sortedLogs.map((log) => {
              const inlineSummary = getInlineAiSummary(log);
              const aiEntry = aiByLogId[log.id];

              const aiSummary = inlineSummary || aiEntry?.summary || "";
              const aiLabel = aiEntry?.label || "";
              const aiHashtag = aiEntry?.hashtag || "";
              const showAiFallback = !aiSummary && aiEntry?.status === "missing";

              return (
                <article key={log.id} className="maintenance-feed-card">
                  <div className="maintenance-feed-card__top">
                    <div>
                      <h3>{formatDateTime(getLogTimestamp(log))}</h3>
                      <p className="maintenance-feed-card__meta">
                        Checked by {getCheckedBy(log)}
                      </p>
                    </div>

                    <StatusBadge status={getMaintenanceStatus(log)} />
                  </div>

                  <div className="maintenance-history-metrics">
                    <span>Fan RPM: {log.fan_rpm ?? "—"}</span>
                    <span>Temperature: {log.temperature ?? "—"}</span>
                    <span>Error Snapshot: {log.error_count_snapshot ?? "—"}</span>
                  </div>

                  <div className="maintenance-feed-card__section">
                    <h4>Raw Log</h4>
                    <p>{getRawLog(log)}</p>
                  </div>

                  <div className="maintenance-feed-card__section">
                    <h4>AI Output</h4>

                    {aiSummary ? (
                      <>
                        <p>{aiSummary}</p>

                        {(aiLabel || aiHashtag) && (
                          <div className="maintenance-feed-card__ai-meta">
                            {aiLabel ? (
                              <span className="maintenance-feed-card__ai-chip">
                                {aiLabel}
                              </span>
                            ) : null}

                            {aiHashtag ? (
                              <span className="maintenance-feed-card__ai-chip">
                                {aiHashtag}
                              </span>
                            ) : null}
                          </div>
                        )}
                      </>
                    ) : showAiFallback ? (
                      <p className="table-muted-text">
                        AI output is not available for this maintenance log.
                      </p>
                    ) : (
                      <p className="table-muted-text">Checking for AI output...</p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}