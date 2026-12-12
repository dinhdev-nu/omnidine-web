import ConfirmationDialog from "@/components/ui/confirmation-dialog"
import CategoryFormModal from "./CategoryFormModal"
import CategoryManagerModal from "./CategoryManagerModal"
import MenuItemModal from "./MenuItemModal"
import type { MenuSectionViewProps } from "./menu-section-content.types"

export function MenuDialogs({ controller }: MenuSectionViewProps) {
  const {
    showItemModal,
    isSubmittingMenu,
    isEditingMenuItem,
    setShowItemModal,
    itemModalTriggerRef,
    handleSubmitMenu,
    handleFieldChange,
    itemFormData,
    itemFormErrors,
    showDeleteDialog,
    dispatchMenuUi,
    itemToDelete,
    handleDeleteItem,
    isItemActionPending,
    showDeleteCategoryDialog,
    categoryToDelete,
    handleDeleteCategory,
    isCategoryActionPending,
    showToggleCategoryDialog,
    categoryToToggle,
    handleToggleCategoryActive,
    showCategoryManager,
    categories,
    openEditCategory,
    requestToggleCategory,
    showCategoryModal,
    isSubmittingCategory,
    editingCategoryId,
    categoryName,
    categoryDescription,
    categorySortOrder,
    categoryNameError,
    categorySortOrderError,
    setShowCategoryModal,
    categoryModalTriggerRef,
    categoryManagerTriggerRef,
    handleSubmitCategory,
    setCategoryName,
    setCategoryDescription,
    setCategorySortOrder,
  } = controller
  return (
    <>
      <MenuItemModal
        isOpen={showItemModal}
        isLoading={isSubmittingMenu}
        isEditing={isEditingMenuItem}
        onClose={() => {
          setShowItemModal(false)
        }}
        onSave={handleSubmitMenu}
        onFieldChange={handleFieldChange}
        returnFocusRef={itemModalTriggerRef}
        item={itemFormData}
        errors={itemFormErrors}
        categories={categories}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        className="pos"
        isOpen={showDeleteDialog}
        onClose={() => dispatchMenuUi({ type: "closeDeleteItem" })}
        onConfirm={async () => {
          if (itemToDelete) {
            const ok = await handleDeleteItem(itemToDelete)
            if (ok) {
              dispatchMenuUi({ type: "closeDeleteItem" })
            }
          }
        }}
        title="Lưu trữ món ăn"
        message={
          "Món sẽ được gỡ khỏi thực đơn. Các đơn đã nhận vẫn giữ nguyên thông tin món."
        }
        confirmText="Lưu trữ"
        cancelText="Hủy"
        variant="danger"
        icon="Package"
        isLoading={
          itemToDelete ? isItemActionPending(itemToDelete, "delete") : false
        }
      />

      <ConfirmationDialog
        className="pos"
        isOpen={showDeleteCategoryDialog}
        onClose={() => dispatchMenuUi({ type: "closeDeleteCategory" })}
        onConfirm={async () => {
          if (categoryToDelete) {
            const ok = await handleDeleteCategory(categoryToDelete)
            if (ok) {
              dispatchMenuUi({ type: "closeDeleteCategory" })
            }
          }
        }}
        title="Xóa danh mục"
        message={
          "Danh mục chỉ có thể xóa khi không còn món. Bạn có chắc chắn muốn tiếp tục?"
        }
        confirmText="Xóa"
        cancelText="Hủy"
        variant="danger"
        icon="Trash2"
        isLoading={
          categoryToDelete
            ? isCategoryActionPending(categoryToDelete, "delete")
            : false
        }
      />

      <ConfirmationDialog
        className="pos"
        isOpen={showToggleCategoryDialog}
        onClose={() => dispatchMenuUi({ type: "closeToggleCategory" })}
        onConfirm={async () => {
          if (categoryToToggle) {
            const ok = await handleToggleCategoryActive(
              categoryToToggle.id,
              categoryToToggle.isActive
            )
            if (ok) {
              dispatchMenuUi({ type: "closeToggleCategory" })
            }
          }
        }}
        title="Ẩn danh mục"
        message={`Danh mục "${categoryToToggle?.name ?? ""}" và các món trong đó sẽ không còn hiển thị để đặt mới. Bạn có muốn tiếp tục?`}
        confirmText="Vẫn ẩn"
        cancelText="Hủy"
        variant="warning"
        icon="AlertCircle"
        isLoading={
          categoryToToggle
            ? isCategoryActionPending(categoryToToggle.id, "toggle-active")
            : false
        }
      />

      <CategoryManagerModal
        isOpen={showCategoryManager}
        categories={categories}
        onClose={() =>
          dispatchMenuUi({
            type: "setCategoryManagerOpen",
            isOpen: false,
          })
        }
        onEdit={(category) => {
          openEditCategory(category)
          categoryModalTriggerRef.current = categoryManagerTriggerRef.current
          dispatchMenuUi({
            type: "setCategoryManagerOpen",
            isOpen: false,
          })
        }}
        onToggleActive={requestToggleCategory}
        onDelete={(categoryId) =>
          dispatchMenuUi({
            type: "requestDeleteCategory",
            categoryId,
          })
        }
        isCategoryActionPending={isCategoryActionPending}
        returnFocusRef={categoryManagerTriggerRef}
      />

      <CategoryFormModal
        isOpen={showCategoryModal}
        isSubmitting={isSubmittingCategory}
        isEditing={Boolean(editingCategoryId)}
        categoryName={categoryName}
        categoryDescription={categoryDescription}
        categorySortOrder={categorySortOrder}
        categoryNameError={categoryNameError}
        categorySortOrderError={categorySortOrderError}
        onClose={() => {
          setShowCategoryModal(false)
        }}
        onSubmit={handleSubmitCategory}
        onCategoryNameChange={setCategoryName}
        onCategoryDescriptionChange={setCategoryDescription}
        onCategorySortOrderChange={setCategorySortOrder}
        returnFocusRef={categoryModalTriggerRef}
      />
    </>
  )
}
