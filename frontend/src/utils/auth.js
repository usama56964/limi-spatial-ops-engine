import { STORAGE_KEYS } from "./constants";

export function getStoredToken() {
  return localStorage.getItem(STORAGE_KEYS.TOKEN);
}

export function setStoredToken(token) {
  localStorage.setItem(STORAGE_KEYS.TOKEN, token);
}

export function removeStoredToken() {
  localStorage.removeItem(STORAGE_KEYS.TOKEN);
}