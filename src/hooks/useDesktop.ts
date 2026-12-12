import { useSyncExternalStore } from "react"

// Match Tailwind lg so mobile dialogs never stay modal when hidden by CSS.
const desktop = window.matchMedia("(min-width: 64rem)")
function subscribe(notify: () => void) {
  desktop.addEventListener("change", notify)
  return () => desktop.removeEventListener("change", notify)
}
const matches = () => desktop.matches

export function useDesktop() {
  return useSyncExternalStore(subscribe, matches)
}
