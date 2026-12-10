import type { CartItemModifier } from "../types/cart.types";

/**
 * Normalize string selections so their order does not
 * affect cart-item comparison.
 */
export function normalizeStrings(values: string[]): string[] {
  return [...new Set(values)].sort();
}

/**
 * Normalize instructions for consistent item merging.
 */
export function normalizeNotes(notes: string): string {
  return notes.trim().toLowerCase();
}

/**
 * Generate a unique ID for a cart item.
 */
export function createCartItemId(menuItemId: string): string {
  const uniqueId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return `${menuItemId}-${uniqueId}`;
}

/**
 * Compare modifier selections irrespective of selection order.
 */
export function haveSameModifiers(
  first: CartItemModifier[],
  second: CartItemModifier[],
): boolean {
  const firstIds = first.map((modifier) => modifier.modifierId).sort();

  const secondIds = second.map((modifier) => modifier.modifierId).sort();

  return JSON.stringify(firstIds) === JSON.stringify(secondIds);
}

/**
 * Compare legacy ingredient selections irrespective of order.
 */
export function haveSameLegacySelections(
  first: string[],
  second: string[],
): boolean {
  return (
    JSON.stringify(normalizeStrings(first)) ===
    JSON.stringify(normalizeStrings(second))
  );
}

import type { CartItem } from "../types/cart.types";

/**
 * Calculates an estimated item subtotal for the customer UI.
 *
 * This is only for display. Laravel recalculates trusted
 * menu and modifier prices when the order is submitted.
 */
export function calculateEstimatedCartSubtotal(cartItems: CartItem[]): number {
  return cartItems.reduce((cartTotal, item) => {
    const modifierTotal = item.modifiers.reduce((total, modifier) => {
      // INCLUDE modifiers may add to the item price.
      // EXCLUDE modifiers do not add a charge.
      return (
        total +
        (modifier.modifierType === "include" ? modifier.modifierPrice : 0)
      );
    }, 0);

    const unitPrice = item.menuItem.price + modifierTotal;

    return cartTotal + unitPrice * item.quantity;
  }, 0);
}
