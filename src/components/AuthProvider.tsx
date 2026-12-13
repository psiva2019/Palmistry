"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  picture: string | null;
  readingCount: number;
  lastReadingAt: string | null;
  preferredGender: string | null;
  preferredDominantHand: string | null;
}

export interface RecentReading {
  id: number;
  request_id: string;
  hand_side: string;
  dominant_hand: string;
  gender: string;
  overall_summary_ta: string;
  created_at: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  recentReadings: RecentReading[];
  loading: boolean;
  authError: string;
  refreshSession: () => Promise<void>;
  setSessionData: (user: AuthUser | null, recentReadings?: RecentReading[]) => void;
  setAuthError: (message: string) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [recentReadings, setRecentReadings] = useState<RecentReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  const refreshSession = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/session", { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as { user: AuthUser | null; recentReadings?: RecentReading[] };
      setUser(data.user);
      setRecentReadings(data.recentReadings ?? []);
    } catch {
      // Ignore transient session fetch errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const setSessionData = useCallback((nextUser: AuthUser | null, nextReadings: RecentReading[] = []) => {
    setUser(nextUser);
    setRecentReadings(nextReadings);
    setAuthError("");
    setLoading(false);
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setRecentReadings([]);
  }, []);

  return (
    <AuthContext.Provider value={{ user, recentReadings, loading, authError, refreshSession, setSessionData, setAuthError, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
