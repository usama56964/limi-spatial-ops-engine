//src/context/AuthContext.jsx
import { createContext, useEffect, useMemo, useState } from "react";
import { getMe, loginUser } from "../api/auth.api";
import { removeStoredToken, setStoredToken, getStoredToken } from "../utils/auth";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(getStoredToken());
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(getStoredToken()));
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  async function bootstrapAuth() {
    const existingToken = getStoredToken();

    if (!existingToken) {
      setUser(null);
      setToken(null);
      setIsAuthenticated(false);
      setIsBootstrapping(false);
      return;
    }

    try {
      const data = await getMe();
      setUser(data.user || data);
      setToken(existingToken);
      setIsAuthenticated(true);
    } catch (error) {
      removeStoredToken();
      setUser(null);
      setToken(null);
      setIsAuthenticated(false);
    } finally {
      setIsBootstrapping(false);
    }
  }

  useEffect(() => {
    bootstrapAuth();
  }, []);

  async function login(credentials) {
    const data = await loginUser(credentials);
    const nextToken = data.token;

    setStoredToken(nextToken);
    setToken(nextToken);
    setUser(data.user);
    setIsAuthenticated(true);

    return data;
  }

  function logout() {
    removeStoredToken();
    setToken(null);
    setUser(null);
    setIsAuthenticated(false);
  }

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated,
      isBootstrapping,
      login,
      logout,
      refreshMe: bootstrapAuth,
    }),
    [user, token, isAuthenticated, isBootstrapping]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}