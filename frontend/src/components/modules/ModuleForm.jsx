//src/components/modules/ModuleForm.jsx
import { useEffect, useMemo, useState } from "react";
import { createModule, updateModule } from "../../api/modules.api";
import { useAuth } from "../../hooks/useAuth";
import { ROLES } from "../../utils/constants";

function toDateTimeLocal(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hours = `${date.getHours()}`.padStart(2, "0");
  const minutes = `${date.getMinutes()}`.padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function getInitialFormValues(moduleData) {
  return {
    module_code: moduleData?.module_code || "",
    name: moduleData?.name || "",
    location: moduleData?.location || "",
    last_checked_at: toDateTimeLocal(moduleData?.last_checked_at),
    error_count:
      moduleData?.error_count !== null && moduleData?.error_count !== undefined
        ? String(moduleData.error_count)
        : "0",
  };
}

export default function ModuleForm({
  moduleData = null,
  onSuccess,
  onCancel,
  submitLabel,
}) {
  const { user } = useAuth();
  const isEditMode = Boolean(moduleData?.id);

  const [form, setForm] = useState(() => getInitialFormValues(moduleData));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    setForm(getInitialFormValues(moduleData));
    setErrorMessage("");
    setSuccessMessage("");
  }, [moduleData?.id]);

  const resolvedSubmitLabel = useMemo(() => {
    if (submitLabel) return submitLabel;
    return isEditMode ? "Update Module" : "Create Module";
  }, [isEditMode, submitLabel]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function validateForm() {
    if (user?.role !== ROLES.MANAGER) {
      return "Only managers can create or update modules.";
    }

    if (!form.module_code.trim()) {
      return "Module code is required.";
    }

    if (!form.name.trim()) {
      return "Module name is required.";
    }

    if (!form.location.trim()) {
      return "Location is required.";
    }

    if (form.error_count === "") {
      return "Error count is required.";
    }

    const parsedErrorCount = Number(form.error_count);

    if (!Number.isInteger(parsedErrorCount) || parsedErrorCount < 0) {
      return "Error count must be a non-negative whole number.";
    }

    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const validationError = validateForm();

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    const payload = {
      module_code: form.module_code.trim(),
      name: form.name.trim(),
      location: form.location.trim(),
      last_checked_at: form.last_checked_at
        ? new Date(form.last_checked_at).toISOString()
        : null,
      error_count: Number(form.error_count),
    };

    try {
      setIsSubmitting(true);

      const response = isEditMode
        ? await updateModule(moduleData.id, payload)
        : await createModule(payload);

      setSuccessMessage(
        isEditMode
          ? "Module updated successfully."
          : "Module created successfully."
      );

      if (!isEditMode) {
        setForm(getInitialFormValues(null));
      }

      if (typeof onSuccess === "function") {
        onSuccess(response);
      }
    } catch (error) {
      setErrorMessage(
        error?.data?.message ||
          error?.message ||
          "Failed to save module."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (user?.role !== ROLES.MANAGER) {
    return (
      <div className="form-error" role="alert">
        Only managers can access this form.
      </div>
    );
  }

  return (
    <div className="module-form-card">
      <div className="module-form-card__header">
        <h2>{isEditMode ? "Edit Module" : "Create Module"}</h2>
        <p>
          Enter the module details below. Status is not editable because the
          backend derives it automatically.
        </p>
      </div>

      <form className="module-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="module_code">Module Code</label>
            <input
              id="module_code"
              name="module_code"
              type="text"
              placeholder="Enter module code"
              value={form.module_code}
              onChange={handleChange}
              disabled={isSubmitting}
            />
          </div>

          <div className="form-field">
            <label htmlFor="name">Module Name</label>
            <input
              id="name"
              name="name"
              type="text"
              placeholder="Enter module name"
              value={form.name}
              onChange={handleChange}
              disabled={isSubmitting}
            />
          </div>

          <div className="form-field">
            <label htmlFor="location">Location</label>
            <input
              id="location"
              name="location"
              type="text"
              placeholder="Enter location"
              value={form.location}
              onChange={handleChange}
              disabled={isSubmitting}
            />
          </div>

          <div className="form-field">
            <label htmlFor="last_checked_at">Last Checked At</label>
            <input
              id="last_checked_at"
              name="last_checked_at"
              type="datetime-local"
              value={form.last_checked_at}
              onChange={handleChange}
              disabled={isSubmitting}
            />
          </div>

          <div className="form-field">
            <label htmlFor="error_count">Error Count</label>
            <input
              id="error_count"
              name="error_count"
              type="number"
              min="0"
              step="1"
              placeholder="0"
              value={form.error_count}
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
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving..." : resolvedSubmitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}