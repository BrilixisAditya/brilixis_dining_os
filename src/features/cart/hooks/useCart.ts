import { useEffect, useState } from "react";

import { CartItem, CartItemModifier, CartState } from "../types/cart.types";

import {
  CART_TTL_MS,
  clearCartStorage,
  persistCartToStorage,
  restoreCartFromStorage,
} from "../utils/cartStorage";

import {
  createCartItemId,
  haveSameLegacySelections,
  haveSameModifiers,
  normalizeNotes,
} from "../utils/cartItem.utils";

import { MenuItem } from "@/src/types/menuData";

function useCart(diningSessionId: string | null, canEditCart: boolean = true) {
  const [cartState, setCartState] = useState<CartState>({
    sessionId: diningSessionId,
    items: [],
    updatedAt: null,
    isReady: false,
  });

  /*
   * STEP 1: Restore the cart for the exact dining session.
   */
  useEffect(() => {
    if (!diningSessionId) {
      setCartState({
        sessionId: null,
        items: [],
        updatedAt: null,
        isReady: false,
      });

      return;
    }

    let cancelled = false;

    const sessionId = diningSessionId;

    // Storage validation and restoration are handled by the utility.
    const restoredCart = restoreCartFromStorage(sessionId);

    if (!cancelled) {
      setCartState({
        sessionId,
        items: restoredCart.items,
        updatedAt: restoredCart.updatedAt,
        isReady: true,
      });
    }

    return () => {
      cancelled = true;
    };
  }, [diningSessionId]);

  /*
   * STEP 2: Persist cart changes.
   *
   * This effect only writes after the correct session's
   * cart has finished restoring.
   */
  useEffect(() => {
    if (
      !diningSessionId ||
      cartState.sessionId !== diningSessionId ||
      !cartState.isReady
    ) {
      return;
    }

    if (cartState.items.length === 0) {
      clearCartStorage(diningSessionId);
      return;
    }

    if (cartState.updatedAt === null) return;

    persistCartToStorage(diningSessionId, cartState.items, cartState.updatedAt);
  }, [diningSessionId, cartState]);

  /*
   * STEP 3: Automatically expire an abandoned cart
   * even if the browser tab remains open.
   */
  useEffect(() => {
    if (
      !diningSessionId ||
      cartState.sessionId !== diningSessionId ||
      !cartState.isReady ||
      cartState.items.length === 0 ||
      cartState.updatedAt === null
    ) {
      return;
    }

    const expiresAt = cartState.updatedAt + CART_TTL_MS;
    const remainingTime = Math.max(0, expiresAt - Date.now());

    const timeoutId = window.setTimeout(() => {
      setCartState((previousState) => {
        // Don't expire a cart that has been modified since
        // this expiration timer was scheduled.
        if (
          previousState.sessionId !== diningSessionId ||
          previousState.updatedAt !== cartState.updatedAt
        ) {
          return previousState;
        }

        return {
          ...previousState,
          items: [],
          updatedAt: null,
        };
      });
    }, remainingTime);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [diningSessionId, cartState]);

  const isCartReady =
    diningSessionId !== null &&
    cartState.sessionId === diningSessionId &&
    cartState.isReady;

  const cart = isCartReady ? cartState.items : [];

  /*
   * Internal helper for adding or merging cart lines.
   */
  const addOrMergeCartItem = (newItem: Omit<CartItem, "id">): void => {
    if (!diningSessionId || !isCartReady || !canEditCart) return;

    // Generate outside the state updater.
    const newCartItemId = createCartItemId(newItem.menuItem.id);

    setCartState((previousState) => {
      if (
        previousState.sessionId !== diningSessionId ||
        !previousState.isReady
      ) {
        return previousState;
      }

      const existingIndex = previousState.items.findIndex(
        (cartItem) =>
          cartItem.menuItem.id === newItem.menuItem.id &&
          haveSameModifiers(cartItem.modifiers, newItem.modifiers) &&
          haveSameLegacySelections(
            cartItem.excludedIngredients,
            newItem.excludedIngredients,
          ) &&
          haveSameLegacySelections(
            cartItem.addedIngredients,
            newItem.addedIngredients,
          ) &&
          normalizeNotes(cartItem.customInstructions) ===
            normalizeNotes(newItem.customInstructions),
      );

      let updatedItems: CartItem[];

      if (existingIndex >= 0) {
        updatedItems = previousState.items.map((cartItem, index) =>
          index === existingIndex
            ? {
                ...cartItem,
                quantity: cartItem.quantity + newItem.quantity,
              }
            : cartItem,
        );
      } else {
        updatedItems = [
          ...previousState.items,
          {
            ...newItem,
            id: newCartItemId,
          },
        ];
      }

      return {
        ...previousState,
        items: updatedItems,
        updatedAt: Date.now(),
      };
    });
  };

  /**
   * Temporary legacy function.
   * Remove after all old customization components are migrated.
   */
  const addToCart = (
    item: MenuItem,
    quantity: number,
    excludedIngredients: string[],
    addedIngredients: string[],
    customInstructions: string,
  ): void => {
    if (!Number.isFinite(quantity) || quantity <= 0) return;

    addOrMergeCartItem({
      menuItem: item,
      quantity,
      modifiers: [],
      excludedIngredients: [...excludedIngredients],
      addedIngredients: [...addedIngredients],
      customInstructions,
    });
  };

  /**
   * Database-backed modifier cart function.
   */
  const addConfiguredToCart = (
    item: MenuItem,
    quantity: number,
    modifiers: CartItemModifier[],
    customInstructions: string,
  ): void => {
    if (!Number.isFinite(quantity) || quantity <= 0) return;

    const uniqueModifiers = [
      ...new Map(
        modifiers.map((modifier) => [modifier.modifierId, modifier]),
      ).values(),
    ];

    const excludedIngredients = uniqueModifiers
      .filter((modifier) => modifier.modifierType === "exclude")
      .map((modifier) => modifier.modifierName);

    const addedIngredients = uniqueModifiers
      .filter((modifier) => modifier.modifierType === "include")
      .map((modifier) => modifier.modifierName);

    addOrMergeCartItem({
      menuItem: item,
      quantity,
      modifiers: uniqueModifiers,
      excludedIngredients,
      addedIngredients,
      customInstructions,
    });
  };

  const removeFromCart = (cartItemId: string): void => {
    if (!isCartReady || !diningSessionId || !canEditCart) return;

    setCartState((previousState) => {
      if (
        previousState.sessionId !== diningSessionId ||
        !previousState.isReady
      ) {
        return previousState;
      }

      const updatedItems = previousState.items.filter(
        (item) => item.id !== cartItemId,
      );

      if (updatedItems.length === previousState.items.length) {
        return previousState;
      }

      return {
        ...previousState,
        items: updatedItems,
        updatedAt: Date.now(),
      };
    });
  };

  const updateCartItemQuantity = (
    cartItemId: string,
    quantity: number,
  ): void => {
    if (!canEditCart) return;
    if (!Number.isFinite(quantity)) return;

    if (quantity <= 0) {
      removeFromCart(cartItemId);
      return;
    }

    if (!isCartReady || !diningSessionId) return;

    setCartState((previousState) => {
      if (
        previousState.sessionId !== diningSessionId ||
        !previousState.isReady
      ) {
        return previousState;
      }

      const existingItem = previousState.items.find(
        (item) => item.id === cartItemId,
      );

      if (!existingItem || existingItem.quantity === quantity) {
        return previousState;
      }

      return {
        ...previousState,
        items: previousState.items.map((item) =>
          item.id === cartItemId ? { ...item, quantity } : item,
        ),
        updatedAt: Date.now(),
      };
    });
  };

  const clearCart = (): void => {
    if (!isCartReady || !diningSessionId) return;

    setCartState((previousState) => {
      if (
        previousState.sessionId !== diningSessionId ||
        !previousState.isReady ||
        previousState.items.length === 0
      ) {
        return previousState;
      }

      return {
        ...previousState,
        items: [],
        updatedAt: Date.now(),
      };
    });
  };

  return {
    cart,
    isCartReady,
    canEditCart,
    addToCart,
    addConfiguredToCart,
    removeFromCart,
    updateCartItemQuantity,
    clearCart,
  };
}

export default useCart;
