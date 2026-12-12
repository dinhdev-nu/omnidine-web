import LandingMain from "@/features/home/LandingMain"
import LandingSection from "@/features/home/LandingSection"
import { HomeLayout } from "@/layouts/home/HomeLayout"

export function HomePage() {
  return (
    <HomeLayout>
      <LandingMain />
      <LandingSection />
    </HomeLayout>
  )
}
