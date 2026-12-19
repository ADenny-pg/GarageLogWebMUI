// Garage Log: who is logged in. The token lives in localStorage so a refresh keeps you signed in.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { api, getToken, setToken, setUnauthorizedHandler } from "./api";
import type { AuthResponse } from "./types";

interface User {
  id: number;
  username: string;
  firstName: string;
}

export interface SignupDetails {
  username: string;
  password: string;
  first_name: string;
  last_name: string;
  email: string;
}

interface AuthContextValue {
  user: User | null;
  login: (username: string, password: string) => Promise<void>;
  signup: (details: SignupDetails) => Promise<void>;
  logout: () => Promise<void>;
}

const USER_KEY = "garage-log-user";
const AuthContext = createContext<AuthContextValue | null>(null);

function loadUser(): User | null {
  if (!getToken()) return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

function saveSession(res: AuthResponse): User {
  const user: User = { id: res.user.id, username: res.user.username, firstName: res.owner.first_name };
  setToken(res.token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
}

function clearSession(): void {
  setToken(null);
  localStorage.removeItem(USER_KEY);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(loadUser);

  // If the server rejects our token, drop the session so the app sends us to the login page.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const res = await api<AuthResponse>("/login/", { method: "POST", body: { username, password }, auth: false });
    setUser(saveSession(res));
  }, []);

  const signup = useCallback(async (details: SignupDetails) => {
    const res = await api<AuthResponse>("/signup/", { method: "POST", body: details, auth: false });
    setUser(saveSession(res));
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("/logout/", { method: "POST" }); // revokes the token on the server
    } catch {
      // even if the server can't be reached, log out here
    }
    clearSession();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, login, signup, logout }), [user, login, signup, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
