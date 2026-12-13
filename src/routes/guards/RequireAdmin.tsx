import { Navigate, Outlet } from "react-router-dom"
import { useSessionStore } from "@/stores/session-store"
import { WORKSPACE_PATH } from "../paths"

export function RequireAdmin() {
  const admin = useSessionStore((s) => s.user?.system_role === "admin")
  return admin ? <Outlet /> : <Navigate replace to={WORKSPACE_PATH} />
}
