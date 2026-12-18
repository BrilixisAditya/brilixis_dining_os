import { useCallback, useEffect, useState } from "react";

import useOrders from "../../../hooks/useOrders";
import useModifierGroups from "../../../hooks/useModifierGroups";
import useMenuItemModifierGroups from "../../../hooks/useMenuItemModifierGroups";
import useModifiers from "../../../hooks/useModifiers";
import type { ModifyOrderItemsPayload } from "../../../services/order.service";
import type { RestaurantMenuItem } from "../../../types/types";

// Derive types from the existing hooks.
type WaiterOrderItem = ReturnType<
  typeof useOrders
>["waiterOrders"][number]["items"][number];

type ModifierGroupAssignment = ReturnType<
  typeof useMenuItemModifierGroups
>["assignments"][number];

export type UpdateOrderItemPayload = Extract<
  ModifyOrderItemsPayload,
  { action: "update" }
>;

export type AddOrderItemPayload = Extract<
  ModifyOrderItemsPayload,
  { action: "add" }
>;

interface CommonOrderItemEditorProps {
  isOpen: boolean;
  orderNotes: string | null;
  onClose: () => void;
}

export type OrderItemEditorModalProps =
  | (CommonOrderItemEditorProps & {
      mode: "edit";
      item: WaiterOrderItem | null;
      onSave: (payload: UpdateOrderItemPayload) => Promise<void>;
    })
  | (CommonOrderItemEditorProps & {
      mode: "add";
      item: RestaurantMenuItem | null;
      onSave: (payload: AddOrderItemPayload) => Promise<void>;
    });

interface ModifierGroupEditorProps {
  assignment: ModifierGroupAssignment;
  selectedModifierIds: string[];
  onToggleModifier: (modifierId: string) => void;
  onValidationChange: (groupId: string, isValid: boolean) => void;
}

/*
|--------------------------------------------------------------------------
| Individual modifier group
|--------------------------------------------------------------------------
|
| Each instance loads modifiers for one assigned group.
| This keeps useModifiers() inside a proper React component.
|
*/

function ModifierGroupEditor({
  assignment,
  selectedModifierIds,
  onToggleModifier,
  onValidationChange,
}: ModifierGroupEditorProps) {
  const { modifiers, isLoading, error } = useModifiers({
    modifierGroupId: String(assignment.modifierGroupId),
    modifierGroupName: assignment.modifierGroupName,
  });

  const groupId = String(assignment.modifierGroupId);

  const minSelection = Number(assignment.minSelection ?? 0);

  const rawMaxSelection = assignment.maxSelection;
  const maxSelection =
    rawMaxSelection == null
      ? Number.POSITIVE_INFINITY
      : Number(rawMaxSelection);

  const selectedCount = modifiers.filter((modifier) =>
    selectedModifierIds.includes(String(modifier.id)),
  ).length;

  const hasInactiveSelection = modifiers.some(
    (modifier) =>
      selectedModifierIds.includes(String(modifier.id)) &&
      modifier.status !== "active",
  );

  const isValid =
    !isLoading &&
    !error &&
    !hasInactiveSelection &&
    selectedCount >= minSelection &&
    selectedCount <= maxSelection;

  useEffect(() => {
    if (isLoading) {
      return;
    }

    onValidationChange(groupId, isValid);
  }, [groupId, isLoading, isValid, onValidationChange]);

  const isExclusionGroup = assignment.modifierGroupType === "exclude";

  const positivePrices = modifiers
    .map((modifier) => Number(modifier.modifierPrice) || 0)
    .filter((price) => price > 0);

  const hasPaidOptions = positivePrices.length > 0;

  const samePaidPrice =
    hasPaidOptions &&
    positivePrices.every((price) => price === positivePrices[0])
      ? positivePrices[0]
      : null;

  const groupTitle = isExclusionGroup
    ? "EXCLUSIONS"
    : assignment.modifierGroupName.toUpperCase();

  return (
    <section>
      {/* Group heading */}
      <div className="mb-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[11px] font-mono font-bold tracking-[0.12em] text-[#6B7280]">
            {groupTitle}
          </h3>

          {!isLoading && !error && (
            <span className="text-[9px] font-mono uppercase text-[#9CA3AF]">
              {isExclusionGroup
                ? `${selectedCount} excluded`
                : `${selectedCount} selected`}
            </span>
          )}
        </div>

        {isExclusionGroup ? (
          <p className="mt-1 text-[10px] font-mono text-[#9CA3AF]">
            Select ingredients to exclude from this dish
          </p>
        ) : samePaidPrice !== null ? (
          <p className="mt-1 text-[10px] font-mono font-bold tracking-[0.08em] text-[#6B7280]">
            (+₹{samePaidPrice.toFixed(0)} EACH)
          </p>
        ) : (
          <p className="mt-1 text-[10px] font-mono text-[#9CA3AF]">
            {assignment.modifierGroupName}
          </p>
        )}
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="rounded-2xl border border-[#ECE7E1] bg-white px-4 py-5">
          <p className="text-xs text-[#9CA3AF]">Loading options...</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3">
          <p className="text-xs text-rose-700">{error}</p>
        </div>
      )}

      {/* Empty */}
      {!isLoading && !error && modifiers.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[#DED8D0] bg-[#FFFDF8] px-4 py-5">
          <p className="text-xs text-[#9CA3AF]">
            No options available in this group.
          </p>
        </div>
      )}

      {/* Modifier options */}
      {!isLoading && !error && modifiers.length > 0 && (
        <div
          className={
            isExclusionGroup
              ? "grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              : "space-y-2.5"
          }
        >
          {modifiers.map((modifier) => {
            const modifierId = String(modifier.id);
            const isSelected = selectedModifierIds.includes(modifierId);

            const isActive = modifier.status === "active";

            const price = Number(modifier.modifierPrice) || 0;

            const isMaximumReached = selectedCount >= maxSelection;

            const isDisabled = !isSelected && (!isActive || isMaximumReached);

            let optionLabel = modifier.name;

            if (isExclusionGroup) {
              optionLabel = isSelected
                ? `exclude ${modifier.name}`
                : `keep ${modifier.name}`;
            }

            const baseClasses =
              "w-full text-left rounded-2xl border px-4 py-3 transition-all duration-150";

            let stateClasses = "";

            if (isExclusionGroup) {
              if (isSelected) {
                stateClasses = "border-[#E76F51] bg-[#FFF4F1] text-[#C9553E]";
              } else {
                stateClasses =
                  "border-[#ECE7E1] bg-white text-[#2D2D2D] hover:border-[#D8D0C8] hover:bg-[#FFFDF8]";
              }
            } else if (isSelected) {
              stateClasses =
                "border-emerald-400 bg-emerald-50 text-emerald-700";
            } else {
              stateClasses =
                "border-[#ECE7E1] bg-white text-[#2D2D2D] hover:border-[#D8D0C8] hover:bg-[#FFFDF8]";
            }

            if (isDisabled) {
              stateClasses += " opacity-40 cursor-not-allowed";
            }

            return (
              <button
                key={modifierId}
                type="button"
                disabled={isDisabled}
                onClick={() => onToggleModifier(modifierId)}
                className={`${baseClasses} ${stateClasses}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block text-xs font-display font-bold">
                      {isExclusionGroup && (
                        <span className="mr-1.5 font-mono">
                          {isSelected ? "×" : "✓"}
                        </span>
                      )}

                      {!isExclusionGroup && isSelected && (
                        <span className="mr-1.5 font-mono">✓</span>
                      )}

                      {optionLabel}
                    </span>

                    {!isActive && (
                      <span className="mt-1 block text-[9px] font-mono uppercase">
                        {modifier.status}
                      </span>
                    )}
                  </span>

                  {price !== 0 && (
                    <span className="shrink-0 text-[11px] font-mono font-bold">
                      {price > 0 ? "+" : "-"}₹{Math.abs(price).toFixed(0)}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Validation */}
      {!isLoading && !isValid && (
        <p className="mt-2 text-[10px] font-mono text-rose-600">
          {hasInactiveSelection
            ? "Remove inactive or unavailable modifiers before saving."
            : selectedCount < minSelection
              ? `Select at least ${minSelection} option(s).`
              : `Select no more than ${maxSelection} option(s).`}
        </p>
      )}
    </section>
  );
}

/*
|--------------------------------------------------------------------------
| Order item editor modal
|--------------------------------------------------------------------------
*/

const OrderItemEditorModal = (props: OrderItemEditorModalProps) => {
  const { isOpen, orderNotes, onClose } = props;

  const [quantity, setQuantity] = useState(1);

  const [selectedModifierIds, setSelectedModifierIds] = useState<string[]>([]);

  const [groupValidation, setGroupValidation] = useState<
    Record<string, boolean>
  >({});

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [chefInstructions, setChefInstructions] = useState(""); // notes for chef

  // Load modifier groups for fallback assignment normalization.
  const { modifierGroups } = useModifierGroups();

  // Load assignments for the currently edited menu item.
  const menuItemId =
    !isOpen || !props.item
      ? ""
      : props.mode === "edit"
        ? props.item.menuItemId
        : props.item.id;

  const {
    assignments,
    isLoading: isLoadingAssignments,
    error: assignmentsError,
  } = useMenuItemModifierGroups({
    menuItemId,
    modifierGroups,
  });

  // Initialize the editor whenever a different item is opened.
  useEffect(() => {
    if (!isOpen || !props.item) return;

    if (props.mode === "edit") {
      setQuantity(props.item.quantity);

      setSelectedModifierIds([
        ...new Set(props.item.modifiers.map((modifier) => modifier.modifierId)),
      ]);
    } else {
      // A new menu item starts with quantity 1 and no selections.
      setQuantity(1);
      setSelectedModifierIds([]);
    }

    // Chef Instructions belong to the entire order.
    setChefInstructions(orderNotes ?? "");

    setGroupValidation({});
    setSaveError(null);
  }, [isOpen, props.mode, props.item?.id, orderNotes]);

  const handleToggleModifier = useCallback((modifierId: string) => {
    setSelectedModifierIds((currentIds) =>
      currentIds.includes(modifierId)
        ? currentIds.filter((id) => id !== modifierId)
        : [...currentIds, modifierId],
    );
  }, []);

  const handleGroupValidationChange = useCallback(
    (groupId: string, isValid: boolean) => {
      setGroupValidation((current) => {
        if (current[groupId] === isValid) {
          return current;
        }

        return {
          ...current,
          [groupId]: isValid,
        };
      });
    },
    [],
  );

  const areModifierGroupsValid = assignments.every(
    (assignment) =>
      groupValidation[String(assignment.modifierGroupId)] === true,
  );

  const canSave =
    Boolean(props.item) &&
    Number.isInteger(quantity) &&
    quantity >= 1 &&
    !isLoadingAssignments &&
    !assignmentsError &&
    areModifierGroupsValid &&
    !isSaving;

  const handleSave = async () => {
    if (!props.item || !canSave) return;

    const modifierIds = selectedModifierIds.map(Number);

    if (modifierIds.some((id) => !Number.isSafeInteger(id))) {
      setSaveError("Invalid modifier identifier.");
      return;
    }

    setIsSaving(true);
    setSaveError(null);

    try {
      if (props.mode === "edit") {
        const orderItemId = Number(props.item.id);

        if (!Number.isSafeInteger(orderItemId)) {
          throw new Error("Invalid order item identifier.");
        }

        await props.onSave({
          action: "update",
          order_item_id: orderItemId,
          quantity,
          modifiers: modifierIds,
          notes: chefInstructions.trim() || null,
        });
      } else {
        const menuItemId = Number(props.item.id);

        if (!Number.isSafeInteger(menuItemId)) {
          throw new Error("Invalid menu item identifier.");
        }

        await props.onSave({
          action: "add",
          menu_item_id: menuItemId,
          quantity,
          modifiers: modifierIds,
          notes: chefInstructions.trim() || null,
        });
      }

      onClose();
    } catch (error: unknown) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Unable to save this order item.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen || !props.item) {
    return null;
  }

  const item = props.item;

  let displayedPrice: number;
  let modifierCount = 0;

  if (props.mode === "edit") {
    displayedPrice = props.item.unitPrice;
    modifierCount = props.item.modifiers.length;
  } else {
    displayedPrice = props.item.basePrice;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D2D2D]/45 px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-item-editor-title"
    >
      <div className="flex w-full max-w-[560px] max-h-[90vh] flex-col overflow-hidden rounded-[28px] bg-[#FFFDF8] shadow-[0_24px_80px_rgba(45,45,45,0.22)]">
        {/* Header */}
        <div className="shrink-0 border-b border-[#ECE7E1] px-6 pb-4 pt-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="mb-1 text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#E76F51]">
                {props.mode === "add" ? "Add Item" : "Adjust Item"}
              </p>

              <h2
                id="order-item-editor-title"
                className="truncate text-xl font-display font-black text-[#2D2D2D]"
              >
                {item.name}
              </h2>

              <p className="mt-1 text-[10px] font-mono text-[#9CA3AF]">
                ₹{displayedPrice.toFixed(2)}
                {props.mode === "add" ? " base price" : " current unit price"}
                {modifierCount > 0 &&
                  ` · ${modifierCount} selected modifier${
                    modifierCount === 1 ? "" : "s"
                  }`}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="shrink-0 rounded-full px-2 py-1 text-sm font-mono text-[#6B7280] transition-colors hover:bg-[#F3EFEA] hover:text-[#2D2D2D] disabled:opacity-50"
              aria-label="Close editor"
            >
              × <span className="ml-1">Close</span>
            </button>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 no-scrollbar">
          <div className="space-y-6">
            {/* Quantity */}
            <section>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#6B7280]">
                  Quantity
                </span>

                <span className="text-[10px] font-mono text-[#9CA3AF]">
                  Adjust serving count
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-[#ECE7E1] bg-white px-4 py-3">
                <span className="text-xs font-display font-bold text-[#2D2D2D]">
                  {item.name}
                </span>

                <div className="flex items-center gap-1 rounded-full border border-[#ECE7E1] bg-[#FFFDF8] p-1">
                  <button
                    type="button"
                    disabled={quantity <= 1 || isSaving}
                    onClick={() =>
                      setQuantity((currentQuantity) =>
                        Math.max(1, currentQuantity - 1),
                      )
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-[#6B7280] transition-colors hover:bg-[#F3EFEA] disabled:cursor-not-allowed disabled:opacity-30"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>

                  <span className="min-w-8 text-center text-sm font-mono font-bold text-[#2D2D2D]">
                    {quantity}
                  </span>

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() =>
                      setQuantity((currentQuantity) => currentQuantity + 1)
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-[#6B7280] transition-colors hover:bg-[#F3EFEA] disabled:cursor-not-allowed disabled:opacity-30"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>

              {quantity < 1 && (
                <p className="mt-2 text-[10px] font-mono text-rose-600">
                  Quantity must be at least 1.
                </p>
              )}
            </section>

            {/* Modifiers */}
            <section>
              <div className="mb-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#6B7280]">
                    Customize
                  </h3>

                  <span className="text-[9px] font-mono uppercase text-[#9CA3AF]">
                    {assignments.length} group
                    {assignments.length === 1 ? "" : "s"}
                  </span>
                </div>

                <p className="mt-1 text-xs text-[#9CA3AF]">
                  Choose inclusions, exclusions and enhancements for this item.
                </p>
              </div>

              {isLoadingAssignments && (
                <div className="rounded-2xl border border-[#ECE7E1] bg-white px-4 py-5">
                  <p className="text-xs text-[#9CA3AF]">
                    Loading customization options...
                  </p>
                </div>
              )}

              {assignmentsError && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4">
                  <p className="text-xs text-rose-700">{assignmentsError}</p>
                </div>
              )}

              {!isLoadingAssignments &&
                !assignmentsError &&
                assignments.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-[#DED8D0] bg-white px-4 py-5">
                    <p className="text-xs text-[#9CA3AF]">
                      No modifier groups are assigned to this menu item.
                    </p>
                  </div>
                )}

              {!isLoadingAssignments &&
                !assignmentsError &&
                assignments.length > 0 && (
                  <div className="space-y-6">
                    {assignments.map((assignment) => (
                      <ModifierGroupEditor
                        key={assignment.id}
                        assignment={assignment}
                        selectedModifierIds={selectedModifierIds}
                        onToggleModifier={handleToggleModifier}
                        onValidationChange={handleGroupValidationChange}
                      />
                    ))}
                  </div>
                )}
            </section>

            {/* Chef Instructions */}
            <section>
              <div className="mb-3">
                <label
                  htmlFor="chef-instructions"
                  className="block text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#6B7280]"
                >
                  Chef Instructions
                </label>

                <p className="mt-1 text-[10px] text-[#9CA3AF]">
                  Instructions for preparing this order.
                </p>
              </div>

              <textarea
                id="chef-instructions"
                value={chefInstructions}
                onChange={(event) => setChefInstructions(event.target.value)}
                maxLength={2000}
                rows={3}
                placeholder="e.g. make it less spicy, sauce separately..."
                disabled={isSaving}
                className="w-full resize-none rounded-2xl border border-[#ECE7E1] bg-white px-4 py-3 text-sm text-[#2D2D2D] placeholder:text-[#B8B2AA] outline-none transition-colors focus:border-[#E76F51] disabled:bg-[#F7F3EE] disabled:text-[#9CA3AF]"
              />

              <div className="mt-1 flex justify-end">
                <span className="text-[9px] font-mono text-[#B0AAA2]">
                  {chefInstructions.length}/2000
                </span>
              </div>
            </section>

            {/* Error */}
            {saveError && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3"
              >
                <p className="text-xs text-rose-700">{saveError}</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-[#ECE7E1] bg-[#FFFDF8] px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-full px-4 py-2.5 text-[10px] font-mono font-bold uppercase tracking-[0.08em] text-[#6B7280] transition-colors hover:bg-[#F3EFEA] hover:text-[#2D2D2D] disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={!canSave}
              className="rounded-full bg-[#E76F51] px-7 py-3 text-[10px] font-display font-black uppercase tracking-[0.08em] text-white shadow-[0_8px_20px_rgba(231,111,81,0.18)] transition-all hover:bg-[#D95E46] hover:shadow-[0_10px_24px_rgba(231,111,81,0.24)] disabled:cursor-not-allowed disabled:bg-[#D8D0C8] disabled:shadow-none"
            >
              {isSaving
                ? "Saving..."
                : props.mode === "add"
                  ? "Add to Order"
                  : "Apply & Recalculate"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderItemEditorModal;
