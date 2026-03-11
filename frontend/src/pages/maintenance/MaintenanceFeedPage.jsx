//src/pages/maintenance/MaintenanceFeedPage.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { getMaintenanceLogs } from "../../api/maintenance.api";
import { getAiContentByMaintenanceLogId } from "../../api/aiContent.api";
import { getModules } from "../../api/modules.api";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingState from "../../components/common/LoadingState";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";

const POLL_INTERVAL_MS = 12000;

function normalizeList(response, key) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.[key])) return response[key];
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

function getTimeValue(value) {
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

function getLogTimestamp(log) {
  return (
    log.checked_at ||
    log.created_at ||
    log.logged_at ||
    log.updated_at ||
    null
  );
}

function getCheckedBy(log) {
  return (
    log.checked_by_name ||
    log.checked_by_email ||
    log.created_by_name ||
    log.created_by_email ||
    log.user_name ||
    log.user_email ||
    log.technician_name ||
    log.technician_email ||
    "—"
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

function getRawLog(log) {
  return log.raw_log || log.notes || log.description || "No raw log available.";
}

function getModuleDisplay(module, log) {
  return {
    code:
      module?.module_code ||
      log.module_code ||
      "—",
    name:
      module?.name ||
      log.module_name ||
      "Unknown module",
    location:
      module?.location ||
      log.location ||
      "—",
  };
}

function getInlineAiSummary(log) {
  return (
    log.ai_summary ||
    log.summary ||
    ""
  );
}

export default function MaintenanceFeedPage() {
  const [logs, setLogs] = useState([]);
  const [modules, setModules] = useState([]);
  const [aiByLogId, setAiByLogId] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const fetchedAiIdsRef = useRef(new Set());

  useEffect(() => {
    let isMounted = true;
    let intervalId;

    async function loadFeed({ silent = false } = {}) {
      try {
        if (!silent) {
          setIsLoading(true);
        }

        const [logsResponse, modulesResponse] = await Promise.all([
          getMaintenanceLogs(),
          getModules(),
        ]);

        if (!isMounted) return;

        setLogs(normalizeList(logsResponse, "maintenance_logs"));
        setModules(normalizeList(modulesResponse, "modules"));
        setErrorMessage("");
      } catch (error) {
        if (!isMounted) return;

        setErrorMessage(
          error?.data?.message ||
            error?.message ||
            "Failed to load maintenance feed."
        );
      } finally {
        if (isMounted && !silent) {
          setIsLoading(false);
        }
      }
    }

    loadFeed();

    intervalId = window.setInterval(() => {
      loadFeed({ silent: true });
    }, POLL_INTERVAL_MS);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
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

  const sortedLogs = useMemo(() => {
    return [...logs].sort(
      (a, b) => getTimeValue(getLogTimestamp(b)) - getTimeValue(getLogTimestamp(a))
    );
  }, [logs]);

  useEffect(() => {
    let isCancelled = false;

    async function loadMissingAiContent() {
      const missingIds = sortedLogs
        .filter((log) => log?.id)
        .filter((log) => !getInlineAiSummary(log))
        .map((log) => log.id)
        .filter((id) => !fetchedAiIdsRef.current.has(id));

      if (missingIds.length === 0) return;

      missingIds.forEach((id) => fetchedAiIdsRef.current.add(id));

      const results = await Promise.allSettled(
        missingIds.map(async (id) => {
          const response = await getAiContentByMaintenanceLogId(id);
          return { id, ai: normalizeAiResponse(response) };
        })
      );

      if (isCancelled) return;

      setAiByLogId((prev) => {
        const next = { ...prev };

        results.forEach((result, index) => {
          const id = missingIds[index];

          if (result.status === "fulfilled" && result.value?.ai?.summary) {
            next[id] = {
              status: "loaded",
              ...result.value.ai,
            };
          } else {
            next[id] = {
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

  if (isLoading) {
    return <LoadingState message="Loading maintenance feed..." />;
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} />;
  }

  return (
    <div className="maintenance-feed-page">
      <div className="page-header">
        <div>
          <h1>Maintenance Feed</h1>
          <p>
            Live operational activity feed with maintenance logs and AI insights.
          </p>
        </div>
      </div>

      {sortedLogs.length === 0 ? (
        <EmptyState title="No maintenance logs found." />
      ) : (
        <div className="maintenance-feed-list">
          {sortedLogs.map((log) => {
            const relatedModule = moduleMap.get(log.module_id) || log.module || null;
            const moduleInfo = getModuleDisplay(relatedModule, log);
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
                    <div className="maintenance-feed-card__title-row">
                      <h2>{moduleInfo.name}</h2>
                      <span className="maintenance-feed-card__code">
                        {moduleInfo.code}
                      </span>
                    </div>
                    <p className="maintenance-feed-card__meta">
                      {moduleInfo.location} • Checked by {getCheckedBy(log)} •{" "}
                      {formatDateTime(getLogTimestamp(log))}
                    </p>
                  </div>

                  <StatusBadge status={getMaintenanceStatus(log)} />
                </div>

                <div className="maintenance-feed-card__section">
                  <h3>Raw Log</h3>
                  <p>{getRawLog(log)}</p>
                </div>

                <div className="maintenance-feed-card__section">
                  <h3>AI Summary</h3>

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
                      AI summary is not available for this maintenance log.
                    </p>
                  ) : (
                    <p className="table-muted-text">
                      Checking for AI summary...
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}