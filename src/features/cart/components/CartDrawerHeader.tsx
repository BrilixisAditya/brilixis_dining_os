import React from "react";
import { X } from "lucide-react";

interface CartDrawerHeaderProps {
  tableNumber: string;
  title: string;
  onClose: () => void;
}

export const CartDrawerHeader: React.FC<CartDrawerHeaderProps> = ({
  tableNumber,
  title,
  onClose,
}) => {
  return (
    <div
      className="p-6 border-b border-[#ECE7E1] flex justify-between items-center bg-white"
      id="cart-header"
    >
      <div>
        <span className="text-[10px] font-mono tracking-widest text-[#E76F51] font-bold uppercase block">
          Table {tableNumber.toString().padStart(2, "0")} review
        </span>

        <h2 className="text-xl font-display font-black text-[#2D2D2D] tracking-tight mt-0.5">
          {title}
        </h2>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="btn-icon p-2.5 rounded-full"
        id="close-cart-drawer"
        aria-label="Close cart drawer"
      >
        <X size={16} />
      </button>
    </div>
  );
};

export default CartDrawerHeader;
