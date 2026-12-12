import { useParams } from "react-router-dom"
import GuestOrderingScreen from "@/features/guest/ordering/components/GuestOrderingScreen"

export default function GuestMenuPage() {
  const { slug } = useParams()

  return <GuestOrderingScreen restaurantSlug={slug} />
}
