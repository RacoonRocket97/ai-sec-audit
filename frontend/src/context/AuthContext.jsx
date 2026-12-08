// Global auth state: current user + login/register/logout.
// The JWT is kept in localStorage (DECISIONS D4) and added to requests by api/client.js.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/auth.api.js';
import { TOKEN_KEY } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true); // true while we check a saved token

  // On page load: if a token is saved, ask the API who we are.
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setInitializing(false);
      return;
    }
    authApi
      .me()
      .then(setUser)
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setInitializing(false));
  }, []);

  // Any 401 from the API (expired token, deactivated account) logs the user out.
  useEffect(() => {
    const onUnauthorized = () => {
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
    };
    window.addEventListener('aisec:unauthorized', onUnauthorized);
    return () => window.removeEventListener('aisec:unauthorized', onUnauthorized);
  }, []);

  const saveSession = ({ user: loggedIn, token }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(loggedIn);
    return loggedIn;
  };

  const login = useCallback(async (email, password) => saveSession(await authApi.login({ email, password })), []);
  const register = useCallback(async (data) => saveSession(await authApi.register(data)), []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // even if the request fails, we still clear the local session
    }
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isAdmin: user?.role === 'admin', initializing, login, register, logout }),
    [user, initializing, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
