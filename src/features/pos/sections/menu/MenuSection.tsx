import { MenuSectionContent } from "./components/MenuSectionContent"
import { useMenuSectionController } from "./hooks/useMenuSectionController"

export default function MenuSection({
  onMenuChanged,
}: {
  onMenuChanged: () => void
}) {
  const controller = useMenuSectionController(onMenuChanged)
  return <MenuSectionContent controller={controller} />
}
