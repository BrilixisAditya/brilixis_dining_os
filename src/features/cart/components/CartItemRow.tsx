import { motion } from "motion/react";
import { Plus, Minus, Trash2 } from "lucide-react";

import type { CartItem } from "../types/cart.types";

interface CartItemRowProps {
  item: CartItem;
  isLocked: boolean;
  onRemove: (cartItemId: string) => void;
  onQuantityChange: (cartItemId: string, quantity: number) => void;
}

export function CartItemRow({
  item,
  isLocked,
  onRemove,
  onQuantityChange,
}: CartItemRowProps) {
  /*
   * Calculate the price of one configured item,
   * including its selected modifiers.
   */
  const modifierTotal = item.modifiers.reduce(
    (sum, modifier) => sum + modifier.modifierPrice,
    0,
  );

  const itemSingleTotal = item.menuItem.price + modifierTotal;

  const controlClass = `p-1 transition-colors ${
    isLocked
      ? "text-gray-300 cursor-not-allowed"
      : "text-[#6B7280] hover:text-[#E76F51] cursor-pointer"
  }`;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 rounded-2xl bg-white border border-[#ECE7E1] flex gap-4 pr-3.5 relative shadow-brilixis-sm"
    >
      {/* Food thumbnail */}
      <div className="w-16 h-16 rounded-xl overflow-hidden flex-none bg-[#FFFDF8] border border-[#ECE7E1]">
        <img
          src={item.menuItem.imageUrl}
          alt={item.menuItem.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Item details */}
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start gap-1 pb-1">
          <div className="flex gap-2 items-center min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full flex-none border-2 border-white shadow-xs ${
                item.menuItem.isVeg ? "bg-emerald-500" : "bg-[#E76F51]"
              }`}
            />

            <h4 className="text-xs font-display font-extrabold text-[#2D2D2D] truncate leading-tight">
              {item.menuItem.name}
            </h4>
          </div>

          {/* Remove item */}
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            disabled={isLocked}
            className={`p-1 rounded-md transition-colors ml-1 ${
              isLocked
                ? "text-gray-300 cursor-not-allowed"
                : "text-[#6B7280] hover:text-[#E76F51] hover:bg-[#E76F51]/5 cursor-pointer"
            }`}
            title={isLocked ? "Cart is locked" : "Delete Item"}
            aria-label={`Remove ${item.menuItem.name}`}
          >
            <Trash2 size={13} />
          </button>
        </div>

        {/* Selected modifiers */}
        {item.modifiers.length > 0 && (
          <div className="space-y-1 mt-2">
            {item.modifiers.map((modifier) => (
              <div
                key={modifier.modifierId}
                className="flex items-center justify-between gap-2 text-[9px] font-mono"
              >
                <span
                  className={
                    modifier.modifierType === "include"
                      ? "text-emerald-800"
                      : "text-[#6B7280]"
                  }
                >
                  {modifier.modifierType === "include" ? "✓ Add" : "✕ Remove"}{" "}
                  {modifier.modifierName}
                </span>

                <span className="text-[#6B7280]">
                  {modifier.modifierPrice === 0
                    ? "₹0.00"
                    : `₹${modifier.modifierPrice.toFixed(2)}`}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Chef instructions */}
        {item.customInstructions.trim() && (
          <div className="bg-[#FFFDF8] border border-[#ECE7E1] rounded-xl p-2 mt-2">
            <span className="text-[8px] font-mono font-bold text-[#6B7280]">
              NOTES FOR CHEF:
            </span>

            <p className="text-[9px] text-[#2D2D2D] leading-snug italic">
              "{item.customInstructions.trim()}"
            </p>
          </div>
        )}

        {/* Quantity controls and line subtotal */}
        <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-[#ECE7E1]">
          <div className="flex items-center bg-white border border-[#ECE7E1] rounded-xl p-1">
            <button
              type="button"
              onClick={() => onQuantityChange(item.id, item.quantity - 1)}
              disabled={isLocked}
              className={controlClass}
              title={isLocked ? "Cart is locked" : "Decrease quantity"}
              aria-label="Decrease quantity"
            >
              <Minus size={11} />
            </button>

            <span className="px-2 min-w-[1.5rem] text-center font-mono font-bold text-[#2D2D2D] text-xs">
              {item.quantity}
            </span>

            <button
              type="button"
              onClick={() => onQuantityChange(item.id, item.quantity + 1)}
              disabled={isLocked}
              className={controlClass}
              title={isLocked ? "Cart is locked" : "Increase quantity"}
              aria-label="Increase quantity"
            >
              <Plus size={11} />
            </button>
          </div>

          <div className="font-mono text-xs text-[#2D2D2D] font-bold">
            ₹{itemSingleTotal * item.quantity}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
