import { apiFetch } from "./client";

export function getModules() {
  return apiFetch("/api/modules");
}

export function getAtRiskModules() {
  return apiFetch("/api/modules/at-risk");
}

export function getModuleById(id) {
  return apiFetch(`/api/modules/${id}`);
}

export function createModule(payload) {
  return apiFetch("/api/modules", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateModule(id, payload) {
  return apiFetch(`/api/modules/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}