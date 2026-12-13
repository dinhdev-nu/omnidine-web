import { useEffect } from "react"
import { useLocation } from "react-router-dom"
import LandingMain from "@/features/home/LandingMain"
import LandingSection from "@/features/home/LandingSection"
import { HomeLayout } from "@/layouts/home/HomeLayout"

export function HomePage() {
  const { hash } = useLocation()

  useEffect(() => {
    if (!hash) return
    const target = document.getElementById(hash.slice(1))
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: "start" })
  }, [hash])

  return (
    <HomeLayout>
      <LandingMain />
      <LandingSection />
    </HomeLayout>
  )
}
