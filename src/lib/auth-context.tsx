"use client";

import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import type { User, Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { loadState, saveState } from "./storage";
import type { AppState } from "./types";

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<string | null>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const syncTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const pushToCloud = useCallback(async (uid: string) => {
    const state = loadState();
    await supabase.from("user_progress").upsert({ user_id: uid, state, updated_at: new Date().toISOString() });
  }, []);

  const pullFromCloud = useCallback(async (uid: string) => {
    const { data } = await supabase.from("user_progress").select("state").eq("user_id", uid).single();
    if (data?.state) {
      const local = loadState();
      // Merge: prefer cloud for history, keep local recents
      const merged: AppState = {
        ...local,
        ...data.state,
        attempts: mergeAttempts(local.attempts, (data.state as AppState).attempts ?? []),
        dailyLog: { ...(data.state as AppState).dailyLog, ...local.dailyLog },
        topicProgress: { ...(data.state as AppState).topicProgress, ...local.topicProgress },
        questionStats: { ...(data.state as AppState).questionStats, ...local.questionStats },
        studiedFormulas: Array.from(new Set([...(data.state as AppState).studiedFormulas ?? [], ...local.studiedFormulas])),
        studiedTraps: Array.from(new Set([...(data.state as AppState).studiedTraps ?? [], ...local.studiedTraps])),
        studiedTopics: Array.from(new Set([...(data.state as AppState).studiedTopics ?? [], ...local.studiedTopics])),
      };
      saveState(merged);
    }
  }, []);

  const startSync = useCallback((uid: string) => {
    if (syncTimer.current) clearInterval(syncTimer.current);
    syncTimer.current = setInterval(() => pushToCloud(uid), 60_000);
    const onUnload = () => pushToCloud(uid);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      if (syncTimer.current) clearInterval(syncTimer.current);
    };
  }, [pushToCloud]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      if (session?.user) {
        pullFromCloud(session.user.id).then(() => startSync(session.user.id));
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        await pullFromCloud(session.user.id);
        startSync(session.user.id);
      } else {
        if (syncTimer.current) clearInterval(syncTimer.current);
      }
    });

    return () => subscription.unsubscribe();
  }, [pullFromCloud, startSync]);

  const signUp = async (email: string, password: string): Promise<string | null> => {
    const { error } = await supabase.auth.signUp({ email, password });
    return error?.message ?? null;
  };

  const signIn = async (email: string, password: string): Promise<string | null> => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error?.message ?? null;
  };

  const signOut = async () => {
    if (user) await pushToCloud(user.id);
    await supabase.auth.signOut();
  };

  const syncNow = async () => {
    if (user) await pushToCloud(user.id);
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signUp, signIn, signOut, syncNow }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

function mergeAttempts(local: AppState["attempts"], cloud: AppState["attempts"]) {
  const seen = new Set<string>();
  return [...local, ...cloud]
    .filter(a => { if (seen.has(a.id)) return false; seen.add(a.id); return true; })
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 100);
}
