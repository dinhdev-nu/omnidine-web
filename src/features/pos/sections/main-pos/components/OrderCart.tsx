import type { CartLine } from "@/features/menu/cart-selection"
import { useRequiredPosData } from "@/features/pos/contexts/usePosContext"
import type { MainPosState, PosOption } from "../main-pos.state"
import type { CartPreview } from "../cart-totals"
import {
  CartItemsList,
  CustomerInfoFields,
  EmptyOrderCart,
  OrderCartHeader,
  OrderContextFields,
  OrderSummary,
} from "./OrderCartSections"

export interface OrderCartProps {
  state: Omit<MainPosState, "cartItems"> & { cartItems: CartLine[] }
  tableOptions: PosOption[]
  orderNumber?: string | null
  onUpdateQuantity: (id: string, quantity: number) => void
  onRemoveItem: (id: string) => void
  onUpdateNote: (id: string, note: string) => void
  onRequestClearCart: () => void
  onTableChange: (value: string) => void
  onOrderTypeChange: (value: string) => void
  onOrderSourceChange: (value: string) => void
  onCustomerNameChange: (value: string) => void
  onCustomerPhoneChange: (value: string) => void
  onOrderNotesChange: (value: string) => void
}

export default function OrderCart({
  state,
  tableOptions,
  orderNumber,
  onUpdateQuantity,
  onRemoveItem,
  onUpdateNote,
  onRequestClearCart,
  onTableChange,
  onOrderTypeChange,
  onOrderSourceChange,
  onCustomerNameChange,
  onCustomerPhoneChange,
  onOrderNotesChange,
  itemCount,
  preview,
}: OrderCartProps & { itemCount: number; preview: CartPreview | null }) {
  const { receiving } = useRequiredPosData()
  if (!itemCount) return <EmptyOrderCart canOrder={receiving.can_order} />
  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <OrderCartHeader
          itemCount={itemCount}
          orderNumber={orderNumber ?? null}
          onClearCart={onRequestClearCart}
        />
        <OrderContextFields
          selectedOrderType={state.selectedOrderType}
          onOrderTypeChange={onOrderTypeChange}
          selectedOrderSource={state.selectedOrderSource}
          onOrderSourceChange={onOrderSourceChange}
          selectedTable={state.selectedTable}
          onTableChange={onTableChange}
          tableOptions={tableOptions}
        />
      </div>
      <CartItemsList
        cartItems={state.cartItems}
        onUpdateQuantity={onUpdateQuantity}
        onRemoveItem={onRemoveItem}
        onUpdateNote={onUpdateNote}
      />
      <CustomerInfoFields
        customerName={state.customerName}
        onCustomerNameChange={onCustomerNameChange}
        customerPhone={state.customerPhone}
        onCustomerPhoneChange={onCustomerPhoneChange}
        orderNotes={state.orderNotes}
        onOrderNotesChange={onOrderNotesChange}
      />
      {preview && <OrderSummary {...preview} />}
    </div>
  )
}
