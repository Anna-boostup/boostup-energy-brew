import { createRoot } from "react-dom/client";
import * as Sentry from "@sentry/react";
import App from "./App.tsx";
import "./index.css";

// Initialize Sentry before anything else
if (import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    release: typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "unknown",
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({
        maskAllText: false,
        maskAllInputs: true,
        blockAllMedia: true,
        unmask: [".sentry-unmask", "[data-sentry-unmask]"],
        mask: [".sentry-mask", "[data-sentry-mask]"],
        unblock: [".sentry-unblock", "[data-sentry-unblock]"],
        block: [".sentry-block", "[data-sentry-block]"],
      }),
    ],
    tracesSampleRate: 1.0,
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
    environment: import.meta.env.MODE,
    ignoreErrors: [
      "Java object is gone",
      "Error invoking postMessage",
      "ResizeObserver loop limit exceeded",
      "ResizeObserver loop completed with undelivered notifications",
    ],
    denyUrls: [/iabjs:\/\//i, /navigation_performance_logger/i],
  });
}

try {
  console.log("BoostUp: Initializing application mount...");
  const rootElement = document.getElementById("root");

  if (!rootElement) {
    throw new Error("Critical Failure: Root element #root not found in DOM.");
  }

  const root = createRoot(rootElement);
  root.render(<App />);
} catch (error: any) {
  console.error("CRITICAL MOUNT FAILURE:", error);
  Sentry.captureException(error);

  const root = document.getElementById("root");
  if (root) {
    root.innerHTML = `
      <div style="min-height:100vh;background:#FFF9DC;color:#1F3516;font-family:'Sora',system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;margin:0;">
        <header style="border-bottom:2px solid #3A572C;padding:0 20px;height:68px;display:flex;align-items:center;justify-content:space-between;">
          <a href="/" style="font-weight:800;font-size:20px;color:#3A572C;text-decoration:none;letter-spacing:0.02em;">BOOST UP</a>
          <a href="/" style="font-weight:600;font-size:14px;color:#3A572C;text-decoration:none;">← Zpět na web</a>
        </header>
        <main style="flex:1;display:flex;align-items:center;justify-content:center;padding:32px 20px;">
          <section style="max-width:480px;width:100%;background:#FFF9DC;border:2px solid #3A572C;border-radius:20px;padding:36px 28px;text-align:center;box-shadow:6px 6px 0 #3A572C;">
            <span style="display:inline-block;background:#3A572C;color:#DEE16B;border-radius:999px;padding:5px 14px;font-size:12px;font-weight:700;text-transform:uppercase;">Dočasný výpadek</span>
            <h1 style="margin:18px 0 12px;font-size:34px;line-height:1.12;font-weight:800;text-transform:uppercase;color:#3A572C;">Web je dočasně nedostupný</h1>
            <p style="margin:0 0 28px;font-size:15px;line-height:1.6;color:#1F3516;">Stránku se nepodařilo načíst. Zkontrolujte prosím připojení a zkuste to za chvíli znovu.</p>
            <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
              <button onclick="window.location.reload()" style="background:#DEE16B;color:#1F3516;border:2px solid #1F3516;border-radius:999px;padding:13px 26px;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer;">Zkusit znovu</button>
              <a href="mailto:info@drinkboostup.cz" style="background:#FFF9DC;color:#3A572C;border:2px solid #3A572C;border-radius:999px;padding:13px 24px;font-size:15px;font-weight:700;text-decoration:none;">Napsat podpoře</a>
            </div>
          </section>
        </main>
      </div>
    `;
  }
}
