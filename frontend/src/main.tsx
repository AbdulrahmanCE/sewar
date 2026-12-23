import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@solvfast/ui/toast";
import { TooltipProvider } from "@solvfast/ui";
import { queryClient } from "@/lib/queryClient";
import { AppProvider, DesignSystemBridge } from "@/contexts/AppContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { installChunkReload } from "@/lib/chunkReload";
import App from "./App";
import "./index.css";

// Recover from stale lazy-chunk fetches after a rebuild (B8 §0) — reload once before any error screen.
installChunkReload();
// The design system's glass is a separate stylesheet, loaded AFTER the Tailwind one (see index.css).
import "@solvfast/ui/glass.css";
// SVG country flags for the onboarding (never emoji — Windows shows letters).
import "flag-icons/css/flag-icons.min.css";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <DesignSystemBridge>
          <AuthProvider>
            <TooltipProvider delayDuration={200}>
              <BrowserRouter basename="/sewar">
                <App />
              </BrowserRouter>
            </TooltipProvider>
            <Toaster />
          </AuthProvider>
        </DesignSystemBridge>
      </AppProvider>
    </QueryClientProvider>
  </React.StrictMode>
);
