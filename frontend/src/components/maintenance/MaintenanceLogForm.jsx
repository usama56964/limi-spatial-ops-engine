//src/components/maintenance/MaintenanceLogForm.jsx
import { useEffect, useMemo, useState } from "react";
import { createMaintenanceLog } from "../../api/maintenance.api";
import { getModules } from "../../api/modules.api";
import { useAuth } from "../../hooks/useAuth";
import { ROLES } from "../../utils/constants";

function normalizeModules(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.modules)) return response.modules;
  if (Array.isArray(response?.data)) return response.data;
  return [];
}

function getAiSummaryText(response) {
  if (typeof response?.ai_summary === "string") return response.ai_summary;
  if (typeof response?.data?.ai_summary === "string") return response.data.ai_summary;
  if (typeof response?.maintenance_log?.ai_summary === "string") {
    return response.maintenance_log.ai_summary;
  }
  if (typeof response?.ai_content?.summary === "string") {
    return response.ai_content.summary;
  }
  return "";
}

export default function MaintenanceLogForm({
  defaultModuleId = "",
  onSuccess,
  onCancel,
  submitLabel = "Create Maintenance Log",
}) {
  const { user } = useAuth();

  const canCreateLog = useMemo(() => {
    return [ROLES.MANAGER, ROLES.TECHNICIAN].includes(user?.role);
  }, [user?.role]);

  const [modules, setModules] = useState([]);
  const [isLoadingModules, setIsLoadingModules] = useState(true);

  const [form, setForm] = useState({
    module_id: defaultModuleId,
    raw_log: "",
    temperature: "",
    fan_rpm: "",
    error_count_snapshot: "0",
    maintenance_status: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [returnedAiSummary, setReturnedAiSummary] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadModules() {
      try {
        setIsLoadingModules(true);
        const response = await getModules();

        if (!isMounted) return;
        setModules(normalizeModules(response));
      } catch (error) {
        if (!isMounted) return;
        setErrorMessage(
          error?.data?.message ||
            error?.message ||
            "Failed to load modules."
        );
      } finally {
        if (isMounted) {
          setIsLoadingModules(false);
        }
      }
    }

    loadModules();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      module_id: defaultModuleId || prev.module_id,
    }));
  }, [defaultModuleId]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function validateForm() {
    if (!canCreateLog) {
      return "Only managers and technicians can create maintenance logs.";
    }

    if (!form.module_id) {
      return "Module is required.";
    }

    if (!form.raw_log.trim()) {
      return "Raw log is required.";
    }

    if (!form.maintenance_status.trim()) {
      return "Maintenance status is required.";
    }

    if (form.temperature !== "" && Number.isNaN(Number(form.temperature))) {
      return "Temperature must be a valid number.";
    }

    if (form.fan_rpm !== "" && Number.isNaN(Number(form.fan_rpm))) {
      return "Fan RPM must be a valid number.";
    }

    if (
      form.error_count_snapshot === "" ||
      !Number.isInteger(Number(form.error_count_snapshot)) ||
      Number(form.error_count_snapshot) < 0
    ) {
      return "Error count snapshot must be a non-negative whole number.";
    }

    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSuccessMessage("");
    setErrorMessage("");
    setReturnedAiSummary("");

    const validationError = validateForm();

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    const payload = {
      module_id: form.module_id,
      raw_log: form.raw_log.trim(),
      temperature: form.temperature === "" ? null : Number(form.temperature),
      fan_rpm: form.fan_rpm === "" ? null : Number(form.fan_rpm),
      error_count_snapshot: Number(form.error_count_snapshot),
      maintenance_status: form.maintenance_status.trim(),
    };

    try {
      setIsSubmitting(true);

      const response = await createMaintenanceLog(payload);
      const aiSummaryText = getAiSummaryText(response);

      setSuccessMessage("Maintenance log created successfully.");
      setReturnedAiSummary(aiSummaryText);

      setForm({
        module_id: defaultModuleId || "",
        raw_log: "",
        temperature: "",
        fan_rpm: "",
        error_count_snapshot: "0",
        maintenance_status: "",
      });

      if (typeof onSuccess === "function") {
        onSuccess(response);
      }
    } catch (error) {
      setErrorMessage(
        error?.data?.message ||
          error?.message ||
          "Failed to create maintenance log."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!canCreateLog) {
    return (
      <div className="form-error" role="alert">
        You do not have permission to create maintenance logs.
      </div>
    );
  }

  return (
    <div className="maintenance-log-form-card">
      <div className="maintenance-log-form-card__header">
        <h2>Create Maintenance Log</h2>
        <p>
          Record the latest module check. The backend will update module health
          state automatically.
        </p>
      </div>

      <form className="maintenance-log-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="module_id">Module</label>
            <select
              id="module_id"
              name="module_id"
              value={form.module_id}
              onChange={handleChange}
              disabled={isSubmitting || isLoadingModules || Boolean(defaultModuleId)}
            >
              <option value="">
                {isLoadingModules ? "Loading modules..." : "Select a module"}
              </option>
              {modules.map((module) => (
                <option key={module.id} value={module.id}>
                  {module.module_code} — {module.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="maintenance_status">Maintenance Status</label>
            <input
              id="maintenance_status"
              name="maintenance_status"
              type="text"
              placeholder="e.g. COMPLETED, NEEDS_REVIEW, FAILED"
              value={form.maintenance_status}
              onChange={handleChange}
              disabled={isSubmitting}
            />
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="raw_log">Raw Log</label>
            <textarea
              id="raw_log"
              name="raw_log"
              rows="5"
              placeholder="Enter maintenance notes, findings, and actions taken"
              value={form.raw_log}
              onChange={handleChange}
              disabled={isSubmitting}
            />
          </div>

          <div className="form-field">
            <label htmlFor="temperature">Temperature</label>
            <input
              id="temperature"
              name="temperature"
              type="number"
              step="0.1"
              placeholder="e.g. 24.5"
              value={form.temperature}
              onChange={handleChange}
              disabled={isSubmitting}
            />
          </div>

          <div className="form-field">
            <label htmlFor="fan_rpm">Fan RPM</label>
            <input
              id="fan_rpm"
              name="fan_rpm"
              type="number"
              step="1"
              placeholder="e.g. 1200"
              value={form.fan_rpm}
              onChange={handleChange}
              disabled={isSubmitting}
            />
          </div>

          <div className="form-field">
            <label htmlFor="error_count_snapshot">Error Count Snapshot</label>
            <input
              id="error_count_snapshot"
              name="error_count_snapshot"
              type="number"
              min="0"
              step="1"
              placeholder="0"
              value={form.error_count_snapshot}
              onChange={handleChange}
              disabled={isSubmitting}
            />
          </div>
        </div>

        {successMessage ? (
          <div className="form-success" role="status">
            {successMessage}
          </div>
        ) : null}

        {errorMessage ? (
          <div className="form-error" role="alert">
            {errorMessage}
          </div>
        ) : null}

        {returnedAiSummary ? (
          <div className="form-ai-result">
            <h3>AI Summary</h3>
            <p>{returnedAiSummary}</p>
          </div>
        ) : null}

        <div className="form-actions">
          {typeof onCancel === "function" ? (
            <button
              type="button"
              className="secondary-btn"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancel
            </button>
          ) : null}

          <button
            type="submit"
            className="primary-btn"
            disabled={isSubmitting || isLoadingModules}
          >
            {isSubmitting ? "Saving..." : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}