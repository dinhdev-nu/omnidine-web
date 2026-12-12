import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App"
import { ThemeProvider } from "@/components/theme-provider"
import { restoreSession } from "@/features/auth/session"

// Clear only retired keys. Keep the current theme and pending operations.
try {
  for (const key of [
    "hasSeenAttentionModal",
    "pos_store",
    "omnidine_access_token",
    "omnidine_profile",
    "omnidine_profile:v1",
    "omnidine_preferences",
    "omnidine_preferences:v1",
  ]) {
    localStorage.removeItem(key)
  }
} catch {
  // Storage can be unavailable in private browsing.
}

// Start once, outside StrictMode. Public pages can render during restoration.
void restoreSession()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>
)
