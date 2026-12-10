import type {
  CartItem,
  CartItemModifier,
  CartStorageRecord,
} from "../types/cart.types";

/**
 * Version of the persisted cart structure.
 * Increment this if the storage format changes incompatibly.
 */
const CART_STORAGE_VERSION = 1;

/**
 * Expire abandoned cart drafts after 12 hours.
 */
export const CART_TTL_MS = 12 * 60 * 60 * 1000;

interface RestoredCart {
  items: CartItem[];
  updatedAt: number | null;
}

/**
 * Generate a storage key scoped to one dining session.
 */
function getCartStorageKey(sessionId: string): string {
  return `brilixis:customer-cart:v${CART_STORAGE_VERSION}:${sessionId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === "string")
  );
}

/**
 * Validate a persisted modifier before restoring it.
 */
function isCartItemModifier(value: unknown): value is CartItemModifier {
  if (!isRecord(value)) return false;

  return (
    typeof value.modifierId === "string" &&
    typeof value.modifierGroupId === "string" &&
    typeof value.modifierGroupName === "string" &&
    typeof value.modifierName === "string" &&
    (value.modifierType === "include" || value.modifierType === "exclude") &&
    typeof value.modifierPrice === "number" &&
    Number.isFinite(value.modifierPrice) &&
    value.modifierPrice >= 0
  );
}

/**
 * Validate restored localStorage data.
 *
 * Browser storage is untrusted and may be malformed or edited.
 */
function isPersistedCartItem(value: unknown): value is CartItem {
  if (!isRecord(value)) return false;

  const menuItem = value.menuItem;

  if (!isRecord(menuItem)) return false;

  if (
    typeof menuItem.id !== "string" ||
    typeof menuItem.name !== "string" ||
    typeof menuItem.price !== "number" ||
    !Number.isFinite(menuItem.price) ||
    menuItem.price < 0
  ) {
    return false;
  }

  return (
    typeof value.id === "string" &&
    typeof value.quantity === "number" &&
    Number.isFinite(value.quantity) &&
    value.quantity > 0 &&
    Array.isArray(value.modifiers) &&
    value.modifiers.every(isCartItemModifier) &&
    isStringArray(value.excludedIngredients) &&
    isStringArray(value.addedIngredients) &&
    typeof value.customInstructions === "string"
  );
}

/**
 * Restore a cart belonging to the requested dining session.
 *
 * Invalid, expired or mismatched data is removed.
 */
export function restoreCartFromStorage(sessionId: string): RestoredCart {
  const storageKey = getCartStorageKey(sessionId);

  try {
    const storedValue = localStorage.getItem(storageKey);

    if (!storedValue) {
      return {
        items: [],
        updatedAt: null,
      };
    }

    const parsed: unknown = JSON.parse(storedValue);

    if (
      !isRecord(parsed) ||
      parsed.version !== CART_STORAGE_VERSION ||
      parsed.diningSessionId !== sessionId ||
      typeof parsed.updatedAt !== "number" ||
      !Number.isFinite(parsed.updatedAt) ||
      !Array.isArray(parsed.items) ||
      !parsed.items.every(isPersistedCartItem)
    ) {
      localStorage.removeItem(storageKey);

      return {
        items: [],
        updatedAt: null,
      };
    }

    const now = Date.now();
    const age = now - parsed.updatedAt;

    const isNotExpired = age >= 0 && age < CART_TTL_MS;

    if (isNotExpired && parsed.items.length > 0) {
      return {
        items: parsed.items,
        updatedAt: parsed.updatedAt,
      };
    }

    localStorage.removeItem(storageKey);
  } catch (error) {
    console.warn("Unable to restore customer cart:", error);

    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Browser storage may be unavailable.
    }
  }

  return {
    items: [],
    updatedAt: null,
  };
}

/**
 * Persist the current cart for its exact dining session.
 */
export function persistCartToStorage(
  sessionId: string,
  items: CartItem[],
  updatedAt: number,
): void {
  const storageKey = getCartStorageKey(sessionId);

  const storageRecord: CartStorageRecord = {
    version: CART_STORAGE_VERSION,
    diningSessionId: sessionId,
    updatedAt,
    items,
  };

  try {
    localStorage.setItem(storageKey, JSON.stringify(storageRecord));
  } catch (error) {
    console.warn("Unable to save customer cart:", error);
  }
}

/**
 * Remove the persisted cart for an exact dining session.
 */
export function clearCartStorage(sessionId: string): void {
  const storageKey = getCartStorageKey(sessionId);

  try {
    localStorage.removeItem(storageKey);
  } catch (error) {
    console.warn("Unable to clear customer cart storage:", error);
  }
}
