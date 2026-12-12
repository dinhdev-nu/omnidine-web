import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App"
import { ThemeProvider } from "@/components/theme-provider"
import { restoreSession } from "@/features/auth/session"

// Older clients stored account and restaurant data outside the current session.
try {
  for (const key of [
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
