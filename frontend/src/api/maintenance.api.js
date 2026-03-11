import { apiFetch } from "./client";

export function getMaintenanceLogs() {
  return apiFetch("/api/maintenance-logs");
}

export function getMaintenanceLogById(id) {
  return apiFetch(`/api/maintenance-logs/${id}`);
}

export function createMaintenanceLog(payload) {
  return apiFetch("/api/maintenance-logs", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}