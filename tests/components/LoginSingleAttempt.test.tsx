import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Navigate, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type AuthListener = (event: string, session: any) => void;

const supaHoisted = vi.hoisted(() => {
  const listeners = new Set<AuthListener>();
  return {
    listeners,
    getSession: vi.fn(),
    signInWithPassword: vi.fn(),
    signOut: vi.fn(),
    maybeSingle: vi.fn(),
  };
});

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: supaHoisted.getSession,
      signInWithPassword: supaHoisted.signInWithPassword,
      signOut: supaHoisted.signOut,
      onAuthStateChange: (cb: AuthListener) => {
        supaHoisted.listeners.add(cb);
        return {
          data: {
            subscription: {
              unsubscribe: () => supaHoisted.listeners.delete(cb),
            },
          },
        };
      },
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: supaHoisted.maybeSingle,
        }),
      }),
    }),
  },
}));

import { AuthProvider, useAuth } from "@/context/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import ErrorBoundary from "@/components/ErrorBoundary";
import Login from "@/pages/Login";
import NotFound from "@/pages/NotFound";

function TestRoleGuard({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth();
  if (loading) return <div data-testid="admin-loader">Načítání...</div>;
  if (!profile) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

describe("Single-attempt Login & BoostUp v2 styling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supaHoisted.listeners.clear();
    supaHoisted.getSession.mockResolvedValue({ data: { session: null } });
  });

  afterEach(() => {
    cleanup();
  });

  it("logs in on the VERY FIRST click without unmounting Router even when SIGNED_IN fires mid-flight", async () => {
    const fakeSession = {
      user: {
        id: "user-123",
        email: "zakaznik@drinkboostup.cz",
        user_metadata: { full_name: "Jan Novák", account_type: "personal" },
      },
    };

    supaHoisted.maybeSingle.mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(
            () =>
              resolve({
                data: {
                  id: "user-123",
                  email: "zakaznik@drinkboostup.cz",
                  full_name: "Jan Novák",
                  role: "user",
                  account_type: "personal",
                  address: null,
                  assigned_promo_code: null,
                },
                error: null,
              }),
            60
          )
        )
    );

    supaHoisted.signInWithPassword.mockImplementation(async () => {
      // Přesná reprodukce Supabase chování: SIGNED_IN event dorazí dříve, než se dokončí navigace
      supaHoisted.listeners.forEach((cb) => cb("SIGNED_IN", fakeSession));
      return { data: { user: fakeSession.user, session: fakeSession }, error: null };
    });

    const { container } = render(
      <HelmetProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={["/login"]}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                path="/account"
                element={
                  <ProtectedRoute>
                    <TestRoleGuard>
                      <div data-testid="account-dashboard">Můj účet</div>
                    </TestRoleGuard>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </HelmetProvider>
    );

    await waitFor(() => expect(screen.getByTestId("login-submit-btn")).toBeInTheDocument());

    // Ověření BoostUp v2 designu shodného s hlavní stránkou a pokladnou
    expect(container.querySelector(".boostup-v2")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Zpět na web/i })).toBeInTheDocument();

    fireEvent.change(container.querySelector("#email")!, {
      target: { value: "zakaznik@drinkboostup.cz" },
    });
    fireEvent.change(container.querySelector("#password")!, {
      target: { value: "TajneHeslo123" },
    });

    // JEDINÉ kliknutí na Přihlásit se musí rovnou otevřít /account
    fireEvent.click(screen.getByTestId("login-submit-btn"));

    await waitFor(() => expect(screen.getByTestId("account-dashboard")).toBeInTheDocument());
    expect(supaHoisted.signInWithPassword).toHaveBeenCalledTimes(1);
  });

  it("renders ErrorBoundary (network outage & runtime error) and 404 NotFound in BoostUp v2 design", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const ThrowNetworkError = () => {
      throw new Error("Failed to fetch");
    };

    const { container, unmount } = render(
      <ErrorBoundary>
        <ThrowNetworkError />
      </ErrorBoundary>
    );

    expect(container.querySelector(".boostup-v2")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: /Web je dočasně nedostupný/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Zkusit znovu/i })).toBeInTheDocument();
    unmount();

    const { container: nfContainer } = render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/neexistujici-stranka"]}>
          <NotFound />
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(nfContainer.querySelector(".boostup-v2")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: /Stránka nenalezena/i })).toBeInTheDocument();
    spy.mockRestore();
  });
});
