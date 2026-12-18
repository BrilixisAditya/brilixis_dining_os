import { useEffect, useState } from "react";
import { Search, X, ChevronLeft, ChevronRight, Plus } from "lucide-react";

import useMenuItems from "../../../hooks/useMenuItems";
import useCategories from "../../../hooks/useCategories";

import type { RestaurantMenuItem } from "../../../types/types";

interface AddOrderItemRegistryProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectItem: (item: RestaurantMenuItem) => void;
}

const AddOrderItemRegistry: React.FC<AddOrderItemRegistryProps> = ({
  isOpen,
  onClose,
  onSelectItem,
}) => {
  const [searchInput, setSearchInput] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [page, setPage] = useState(1);

  const { menuItems, pagination, isLoading, error, refreshMenuItems } =
    useMenuItems();

  const {
    categories,
    isLoading: isLoadingCategories,
    error: categoriesError,
  } = useCategories();

  // Load active menu items when the registry opens
  // and whenever search, category or page changes.
  useEffect(() => {
    if (!isOpen) return;

    const timeoutId = window.setTimeout(() => {
      void refreshMenuItems({
        search: searchInput.trim() || undefined,
        category: selectedCategory || undefined,
        status: 1,
        per_page: 12,
        page,
      });
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [isOpen, searchInput, selectedCategory, page, refreshMenuItems]);

  // Reset filters when the registry is opened again.
  useEffect(() => {
    if (!isOpen) return;

    setSearchInput("");
    setSelectedCategory("");
    setPage(1);
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const activeCategories = categories.filter(
    (category) => category.status === "active",
  );

  const handleCategoryChange = (categoryName: string) => {
    setSelectedCategory(categoryName);
    setPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    setPage(1);
  };

  const handleSelectItem = (item: RestaurantMenuItem) => {
    onSelectItem(item);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#2D2D2D]/50 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-item-registry-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[26px] bg-[#FFFDF8] shadow-[0_24px_80px_rgba(45,45,45,0.22)]">
        {/* Header */}
        <div className="shrink-0 border-b border-[#ECE7E1] px-5 py-5 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="mb-1 text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#E76F51]">
                Order Management
              </p>

              <h2
                id="add-item-registry-title"
                className="text-xl font-display font-black text-[#2D2D2D]"
              >
                Add Menu Item
              </h2>

              <p className="mt-1 text-xs text-[#9CA3AF]">
                Browse the menu and select an item to add to this order.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#6B7280] transition-colors hover:bg-[#F3EFEA] hover:text-[#2D2D2D]"
              aria-label="Close menu registry"
            >
              <X size={18} />
            </button>
          </div>

          {/* Search */}
          <div className="relative mt-5">
            <Search
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]"
            />

            <input
              type="search"
              value={searchInput}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder="Search menu items by name..."
              className="w-full rounded-2xl border border-[#ECE7E1] bg-white py-3 pl-11 pr-4 text-sm text-[#2D2D2D] outline-none transition-colors placeholder:text-[#B8B2AA] focus:border-[#E76F51]"
            />
          </div>
        </div>

        {/* Category filters */}
        <div className="shrink-0 border-b border-[#ECE7E1] px-5 py-3 sm:px-7">
          {isLoadingCategories ? (
            <p className="text-xs text-[#9CA3AF]">Loading categories...</p>
          ) : (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => handleCategoryChange("")}
                className={`shrink-0 rounded-full px-4 py-2 text-[10px] font-mono font-bold uppercase tracking-wide transition-colors ${
                  selectedCategory === ""
                    ? "bg-[#E76F51] text-white"
                    : "border border-[#ECE7E1] bg-white text-[#6B7280] hover:border-[#E76F51]"
                }`}
              >
                All Items
              </button>

              {activeCategories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => handleCategoryChange(category.name)}
                  className={`shrink-0 rounded-full px-4 py-2 text-[10px] font-mono font-bold uppercase tracking-wide transition-colors ${
                    selectedCategory === category.name
                      ? "bg-[#E76F51] text-white"
                      : "border border-[#ECE7E1] bg-white text-[#6B7280] hover:border-[#E76F51]"
                  }`}
                >
                  {category.name}
                </button>
              ))}
            </div>
          )}

          {categoriesError && (
            <p className="mt-2 text-[10px] text-rose-600">
              Unable to load categories. You can still browse all items.
            </p>
          )}
        </div>

        {/* Menu results */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#6B7280]">
              Available Menu Items
            </h3>

            <span className="text-[10px] font-mono text-[#9CA3AF]">
              {pagination.total} items
            </span>
          </div>

          {isLoading ? (
            <div className="flex min-h-[200px] items-center justify-center">
              <p className="text-xs text-[#9CA3AF]">Loading menu items...</p>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center">
              <p className="text-sm font-semibold text-rose-700">
                Unable to load menu items.
              </p>

              <p className="mt-1 text-xs text-rose-600">{error}</p>

              <button
                type="button"
                onClick={() => {
                  void refreshMenuItems({
                    search: searchInput.trim() || undefined,
                    category: selectedCategory || undefined,
                    status: 1,
                    per_page: 12,
                    page,
                  });
                }}
                className="mt-3 text-xs font-bold text-[#E76F51] hover:underline"
              >
                Try again
              </button>
            </div>
          ) : menuItems.length === 0 ? (
            <div className="flex min-h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#DED8D0] bg-white p-6 text-center">
              <Search size={24} className="mb-3 text-[#C5BDB4]" />

              <p className="text-sm font-display font-bold text-[#2D2D2D]">
                No menu items found
              </p>

              <p className="mt-1 text-xs text-[#9CA3AF]">
                Try another search or select a different category.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {menuItems
                .filter((item) => item.status === "active")
                .map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col rounded-2xl border border-[#ECE7E1] bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-[#D8D0C8] hover:shadow-[0_8px_20px_rgba(45,45,45,0.05)]"
                  >
                    <div className="mb-2">
                      <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#E76F51]">
                        {item.categoryName}
                      </span>

                      <h4 className="mt-1 text-sm font-display font-black text-[#2D2D2D]">
                        {item.name}
                      </h4>
                    </div>

                    <p className="mb-4 line-clamp-2 min-h-8 flex-1 text-[11px] leading-relaxed text-[#9CA3AF]">
                      {item.description || "No description available."}
                    </p>

                    <div className="flex items-center justify-between gap-3 border-t border-[#F1ECE6] pt-3">
                      <span className="text-sm font-mono font-bold text-[#2D2D2D]">
                        ₹{item.basePrice.toFixed(2)}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleSelectItem(item)}
                        className="flex items-center gap-1.5 rounded-full bg-[#E76F51] px-4 py-2 text-[9px] font-display font-black uppercase tracking-wide text-white transition-colors hover:bg-[#D95E46]"
                      >
                        <Plus size={12} />
                        Select
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#ECE7E1] bg-[#FFFDF8] px-5 py-4 sm:px-7">
          <p className="text-[10px] font-mono text-[#9CA3AF]">
            Page {pagination.currentPage} of {pagination.lastPage}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((current) => current - 1)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ECE7E1] bg-white text-[#6B7280] transition-colors hover:border-[#E76F51] disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>

            <button
              type="button"
              disabled={page >= pagination.lastPage || isLoading}
              onClick={() => setPage((current) => current + 1)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ECE7E1] bg-white text-[#6B7280] transition-colors hover:border-[#E76F51] disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddOrderItemRegistry;
