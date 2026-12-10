export type CartSubmissionOperation = "create-group-order" | "contribution";

export interface CartIdempotencyScope {
  restaurantId: string;
  diningSessionId: string;
  operation: CartSubmissionOperation;
  orderId?: number;
}

/**
 * Generate a unique storage key for a logical submission.
 */
function getStorageKey(scope: CartIdempotencyScope): string {
  const parts = [
    "brilixis:cart-idempotency",
    encodeURIComponent(scope.restaurantId),
    encodeURIComponent(scope.diningSessionId),
    scope.operation,
  ];

  if (scope.operation === "contribution") {
    if (!scope.orderId || scope.orderId <= 0) {
      throw new Error("A valid order ID is required for contributions.");
    }

    parts.push(String(scope.orderId));
  }

  return parts.join(":");
}

/**
 * Retrieve an existing submission key or create a new one.
 *
 * Failed requests retain their key so retries use the
 * same idempotency identity.
 */
export function getOrCreateCartIdempotencyKey(
  scope: CartIdempotencyScope,
): string {
  const storageKey = getStorageKey(scope);

  try {
    const existingKey = sessionStorage.getItem(storageKey);

    if (existingKey && /^[a-zA-Z0-9._:-]{16,64}$/.test(existingKey)) {
      return existingKey;
    }

    const newKey =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    sessionStorage.setItem(storageKey, newKey);

    return newKey;
  } catch (error) {
    throw new Error("Unable to prepare a safe order submission key.", {
      cause: error,
    });
  }
}

/**
 * Clear the key after Laravel confirms successful processing.
 */
export function clearCartIdempotencyKey(scope: CartIdempotencyScope): void {
  try {
    sessionStorage.removeItem(getStorageKey(scope));
  } catch (error) {
    console.warn("Unable to clear cart submission key:", error);
  }
}
