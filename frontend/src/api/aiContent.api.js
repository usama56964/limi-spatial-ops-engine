import { apiFetch } from "./client";

export function getAiContentByMaintenanceLogId(maintenanceLogId) {
  return apiFetch(`/api/ai-content/${maintenanceLogId}`);
}