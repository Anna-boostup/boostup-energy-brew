import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Session, User } from "@supabase/supabase-js";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: "admin" | "user";
  account_type: "personal" | "company" | "admin";
  address: any;
  assigned_promo_code: string | null;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isAdmin: boolean;
  signOut: () => Promise<void>;
  refetchProfile: () => Promise<void>;
  loadSessionProfile: (nextSession: Session | null) => Promise<Profile | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function buildFallbackProfile(authUser: User): Profile {
  const metaType = authUser.user_metadata?.account_type;
  const accountType: Profile["account_type"] =
    metaType === "company" || metaType === "admin" ? metaType : "personal";
  return {
    id: authUser.id,
    email: authUser.email || "",
    full_name: authUser.user_metadata?.full_name || null,
    role: accountType === "admin" ? "admin" : "user",
    account_type: accountType,
    address: null,
    assigned_promo_code: null,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  const loadedUserIdRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ userId: string; promise: Promise<Profile> } | null>(null);

  const fetchProfileForUser = useCallback(async (authUser: User): Promise<Profile> => {
    if (inFlightRef.current?.userId === authUser.id) {
      return inFlightRef.current.promise;
    }

    setProfileLoading(true);
    const promise = (async (): Promise<Profile> => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", authUser.id)
          .maybeSingle();

        const resolved: Profile = !error && data ? (data as Profile) : buildFallbackProfile(authUser);
        if (error) {
          console.error("Error fetching profile:", error);
        }
        loadedUserIdRef.current = authUser.id;
        setProfile(resolved);
        return resolved;
      } catch (error) {
        console.error("Unexpected error fetching profile:", error);
        const fallback = buildFallbackProfile(authUser);
        loadedUserIdRef.current = authUser.id;
        setProfile(fallback);
        return fallback;
      } finally {
        if (inFlightRef.current?.userId === authUser.id) {
          inFlightRef.current = null;
        }
        setProfileLoading(false);
      }
    })();

    inFlightRef.current = { userId: authUser.id, promise };
    return promise;
  }, []);

  const loadSessionProfile = useCallback(
    async (nextSession: Session | null): Promise<Profile | null> => {
      setSession(nextSession);
      const nextUser = nextSession?.user ?? null;
      setUser(nextUser);
      if (!nextUser) {
        loadedUserIdRef.current = null;
        setProfile(null);
        setProfileLoading(false);
        return null;
      }
      return fetchProfileForUser(nextUser);
    },
    [fetchProfileForUser]
  );

  useEffect(() => {
    if (!supabase) {
      console.error("AuthContext: Supabase client is not initialized. Skipping auth checks.");
      setInitialLoading(false);
      return;
    }

    let active = true;

    // 1. Check active session once at startup (only initial boot shows global loader)
    supabase.auth
      .getSession()
      .then(async ({ data: { session: initSession } }) => {
        if (!active) return;
        setSession(initSession);
        setUser(initSession?.user ?? null);
        if (initSession?.user) {
          await fetchProfileForUser(initSession.user);
        }
      })
      .catch((err) => {
        console.error("AuthContext: Error getting session:", err);
      })
      .finally(() => {
        if (active) setInitialLoading(false);
      });

    // 2. Listen for auth changes WITHOUT unmounting <BrowserRouter>
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      console.log("AUTH_TRACE: onAuthStateChange event:", event, "session:", !!nextSession);
      setSession(nextSession);
      const nextUser = nextSession?.user ?? null;
      setUser(nextUser);

      if (nextUser) {
        if (event === "SIGNED_IN" || loadedUserIdRef.current !== nextUser.id) {
          void fetchProfileForUser(nextUser);
        }
      } else {
        loadedUserIdRef.current = null;
        setProfile(null);
        setProfileLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [fetchProfileForUser]);

  const refetchProfile = async () => {
    if (user) {
      await fetchProfileForUser(user);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    loadedUserIdRef.current = null;
    setProfile(null);
    setUser(null);
    setSession(null);
    setProfileLoading(false);
  };

  const loading = initialLoading || profileLoading;

  const value: AuthContextType = {
    session,
    user,
    profile,
    loading,
    isAdmin: profile?.role === "admin" || profile?.account_type === "admin",
    signOut,
    refetchProfile,
    loadSessionProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {initialLoading ? (
        <div data-testid="admin-loader" className="boostup-v2 flex h-screen w-full items-center justify-center bg-bu-cream">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-forest" />
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
