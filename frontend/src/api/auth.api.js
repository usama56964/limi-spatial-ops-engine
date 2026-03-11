import { apiFetch } from "./client";

export function loginUser(payload) {
  return apiFetch("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getMe() {
  return apiFetch("/api/auth/me");
}

export function forgotPassword(payload) {
  return apiFetch("/api/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function resetPassword(payload) {
  return apiFetch("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}