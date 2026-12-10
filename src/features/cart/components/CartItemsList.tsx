import React from "react";

import type { CartItem } from "../types/cart.types";
import { CartItemRow } from "./CartItemRow";

interface CartItemsListProps {
  cart: CartItem[];
  canEditCart: boolean;
  onRemove: (cartItemId: string) => void;
  onQuantityChange: (cartItemId: string, quantity: number) => void;
}

export const CartItemsList: React.FC<CartItemsListProps> = ({
  cart,
  canEditCart,
  onRemove,
  onQuantityChange,
}) => {
  return (
    <div
      className="flex-1 overflow-y-auto px-6 py-4 space-y-4 no-scrollbar bg-white"
      id="items-scroll-view"
    >
      <div className="bg-[#FFFDF8] rounded-2xl p-3 border border-[#ECE7E1] text-[11px] text-[#6B7280] leading-relaxed flex items-center gap-2 mb-2 shadow-brilixis-sm">
        <span className="font-bold text-[#E76F51] text-xs">ℹ</span>

        <span>
          {canEditCart
            ? "Review your items before submitting. After you submit, your cart will lock for this order round."
            : "Your cart is locked for this order round. You can still browse the menu, but cannot change or submit these items."}
        </span>
      </div>

      {cart.map((item) => (
        <CartItemRow
          key={item.id}
          item={item}
          isLocked={!canEditCart}
          onRemove={onRemove}
          onQuantityChange={onQuantityChange}
        />
      ))}
    </div>
  );
};

export default CartItemsList;
