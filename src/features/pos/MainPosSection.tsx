import { useState } from "react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { MenuCatalog } from "@/features/menu/MenuCatalog"
import { posPath } from "@/routes/paths"
import { OrderCart } from "./components/OrderCart"
import { useCart } from "./hooks/useCart"

export default function MainPosSection() {
  const [searchQuery, setSearchQuery] = useState("")
  const [activeCategory, setActiveCategory] = useState("all")
  const cart = useCart()
  const { data } = cart

  return (
    <div className="relative flex h-full min-h-0 flex-col lg:flex-row">
      <MenuCatalog
        catalog={data}
        disabled={!cart.canAdd}
        emptyAction={
          data.capabilities.includes("manage_menu") && (
            <Button asChild variant="outline">
              <Link to={posPath(data.restaurant.slug) + "/menu"}>
                Quản lý thực đơn
              </Link>
            </Button>
          )
        }
        searchQuery={searchQuery}
        activeCategory={activeCategory}
        onSearchQueryChange={setSearchQuery}
        onActiveCategoryChange={setActiveCategory}
        onAddToCart={cart.add}
      />
      <OrderCart cart={cart} />
    </div>
  )
}
