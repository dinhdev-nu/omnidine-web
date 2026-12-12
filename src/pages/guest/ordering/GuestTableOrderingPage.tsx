import { useParams } from "react-router-dom"
import GuestOrderingScreen from "@/features/guest/ordering/components/GuestOrderingScreen"

export default function GuestTableOrderingPage() {
  const { qrCode } = useParams()
  return <GuestOrderingScreen tableQrCode={qrCode} />
}
