import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import crypto from "node:crypto";

// Dev-only: stamp a fresh per-request nonce into every __CSP_NONCE__ placeholder
// in index.html, so view-source mirrors the production behavior where Laravel's
// FrontendController does the same stamping. In production this plugin is a no-op —
// Vite build inlines the placeholder verbatim and Laravel replaces it at request time.
const cspNonceDevPlugin = () => ({
  name: "csp-nonce-dev",
  apply: "serve",
  transformIndexHtml: {
    order: "pre",
    handler(html) {
      const nonce = crypto.createHash("sha256")
        .update(crypto.randomBytes(32))
        .digest("hex");
      return html.replaceAll("__CSP_NONCE__", nonce);
    },
  },
});

/**
 * Resolve %TOKEN_PREFLIGHT_URL% in index.html.
 *
 * Every data request waits on the HMAC bearer from /api/auth/token, and that
 * fetch could only start once the JS bundle had booted — one extra serial
 * round-trip in front of the page's own data. The inline snippet in index.html
 * starts it during HTML parse instead; this plugin fills in the right URL:
 *   dev   -> relative, so Vite's /api proxy handles it (the Laravel dev server
 *            sends no CORS headers, so an absolute URL would fail here)
 *   build -> absolute VITE_API_BASE, matching config/api.js in the browser
 */
const tokenPreflightPlugin = (mode) => ({
  name: "token-preflight-url",
  transformIndexHtml: {
    order: "pre",
    handler(html, ctx) {
      const base = loadEnv(mode, process.cwd(), "").VITE_API_BASE || "";
      const url = ctx.server || !base ? "/api/auth/token" : `${base.replace(/\/+$/, "")}/api/auth/token`;
      return html.replaceAll("%TOKEN_PREFLIGHT_URL%", url);
    },
  },
});

export default defineConfig(({ mode }) => ({
  // Site is hosted at https://dmiher.edu.in/dmiher-web/ — assets must be
  // referenced relative to that subdirectory, not the domain root.
  // Override at build time with `vite build --base=/some-other-path/` if needed.
  base: mode === "production" ? "/dmiher-web/" : "/",
  // base: mode === "production" ? "/" : "/",
  plugins: [
    cspNonceDevPlugin(),
    tokenPreflightPlugin(mode),
    react({
      babel: {
        plugins: [["babel-plugin-react-compiler"]],
      },
    }),
    tailwindcss(),
  ],
  build: {
    // Prevent Vite from inlining any JS/CSS — everything stays as external files.
    // This avoids inline <script>/<style> that would violate strict CSP.
    assetsInlineLimit: 0,
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        // Split the always-needed framework libs into their own long-lived,
        // cacheable chunks so they aren't re-downloaded on every deploy and
        // don't bloat the per-page section chunks. Everything else (the lazy
        // section chunks) is left to Vite's automatic code-splitting.
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (/[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|react-helmet-async)[\\/]/.test(id))
            return "react-vendor";
          if (id.includes("@tanstack")) return "query-vendor";
          if (id.includes("swiper")) return "swiper";
          // NOTE: lucide-react and react-icons are deliberately NOT pinned to
          // manual chunks. They depend on React, and forcing them into their
          // own chunk makes rolldown turn that chunk into a shared re-export
          // hub that every page imports — pulling the full icon set onto every
          // route. Left to automatic splitting, each lands in a shared chunk
          // loaded ONLY by the (lazy) routes that actually import it.
        },
      },
    },
  },
  css: {
    // In dev, Vite injects styles via JS. This is fine because dev CSP is relaxed.
    // In production, styles are extracted to .css files — no inline styles.
    devSourcemap: true,
  },
  server: {
    // Dev server needs relaxed CSP headers for HMR WebSocket + injected modules
    headers: mode === "development" ? {
      "Content-Security-Policy": [
        "default-src 'self'",
        // Third-party hosts mirrored from server.js dev CSP so plain `vite dev`
        // (no SSR) and `dev:ssr` agree. NoPaperForms enquiry widget needs its
        // script + frame allowed; GA/GTM/GetAAI follow the prod whitelist.
        // Niaa chatbot: the current agent is served from a per-agent random
        // subdomain of agent.mymio.ai (script, chat iframe and a blob worker);
        // the nopaperforms.com / npfs.co hosts are the previous generation of
        // the same widget. Without these the floating chat icon never renders.
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://*.agent.mymio.ai https://miocdn.npfs.co https://widgets.in6.nopaperforms.com https://chatbot.in6.nopaperforms.com https://chatcdn.npfs.co https://www.googletagmanager.com https://www.google-analytics.com https://static.getaai.com",
        "worker-src 'self' blob:",
        // fonts.googleapis.com: the dashboard-managed Frontend Theme loads
        // its chosen Google Fonts stylesheets at runtime.
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://*.agent.mymio.ai https://chatbot.in6.nopaperforms.com",
        "img-src 'self' https: data: http://127.0.0.1:8000",
        "font-src 'self' https: data:",
        // media-src: the dashboard-managed Home Page Popup can serve a video
        // from the backend (default-src 'self' would block it).
        "media-src 'self' https: http://127.0.0.1:8000",
        "connect-src 'self' https: http://127.0.0.1:8000 ws://localhost:*",
        "frame-src 'self' https://*.agent.mymio.ai https://widgets.in6.nopaperforms.com https://chatbot.in6.nopaperforms.com",
      ].join("; "),
    } : {},
    // Dev-only: proxy /api to the Laravel backend so image (<img>) requests
    // can be issued same-origin (localhost:5173), avoiding the cross-origin
    // ORB block that otherwise drops 127.0.0.1:8000 <img> loads. Data (axios)
    // calls use the absolute API_BASE and bypass this proxy.
    proxy: {
      // Images (/api/file/*) can go to a SECOND php dev-server instance so
      // dozens of image requests never queue in front of data calls on the
      // single-threaded backend worker (token/API timeouts that look like
      // CORS errors). Opt-in via VITE_FILE_PROXY_TARGET in your local .env
      // (e.g. http://127.0.0.1:8001 with a second `php -S` running); without
      // it, images use the normal 8000 backend and nothing changes.
      // Both targets follow VITE_API_BASE from .env (default 127.0.0.1:8000),
      // so a backend started on another port (e.g. --port=8001 when 8000 is
      // taken by a different project) only needs the .env line changed.
      "/api/file": {
        target:
          loadEnv(mode, process.cwd(), "").VITE_FILE_PROXY_TARGET ||
          loadEnv(mode, process.cwd(), "").VITE_API_BASE ||
          "http://127.0.0.1:8000",
        changeOrigin: true,
      },
      "/api": {
        target:
          loadEnv(mode, process.cwd(), "").VITE_API_BASE ||
          "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
  ssr: {
    // react-helmet-async ships as CommonJS only; Vite SSR's strict ESM module
    // runner errors with "Named export 'HelmetProvider' not found" if it stays
    // external. Bundling it in via noExternal sidesteps the CJS interop trap.
    noExternal: ["react-helmet-async"],
  },
}));
