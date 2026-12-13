import {
  CollaborationSection,
  CommunicationFeaturesSection,
  FinalCalloutSection,
  ManagementFeaturesSection,
  PerformanceCalloutSection,
  ProductivitySection,
} from "./landing-main/FeatureSections"
import { LandingHeroSection } from "./landing-main/LandingHeroSection"

export default function LandingMain() {
  return (
    <>
      <LandingHeroSection />
      <CommunicationFeaturesSection />
      <ManagementFeaturesSection />
      <PerformanceCalloutSection />
      <CollaborationSection />
      <ProductivitySection />
      <FinalCalloutSection />
    </>
  )
}
