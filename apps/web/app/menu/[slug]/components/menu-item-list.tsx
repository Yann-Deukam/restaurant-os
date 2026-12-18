
import type {
  MenuCategory,
  MenuItem,
} from "@/lib/cart.types";
import MenuItemCard from "./menu-item-card";

interface Props {
  categories: MenuCategory[];
  items: MenuItem[];
  activeCategory: string | null;
  currency: string;
  onSelectItem: (item: MenuItem) => void;
}

export default function MenuItemList({
  categories,
  items,
  activeCategory,
  currency,
  onSelectItem,
}: Props) {
  const visibleCategories = categories.filter(
    (category) =>
      activeCategory === null || category.id === activeCategory,
  );

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-8 md:px-8 md:py-10">
      {visibleCategories.map((category) => {
        const categoryItems = items
          .filter((item) => item.category_id === category.id)
          .sort((a, b) => a.display_order - b.display_order);

        if (categoryItems.length === 0) return null;

        return (
          <section
            key={category.id}
            id={`category-${category.id}`}
            className="scroll-mt-24"
          >
            <div className="mb-5">
              <h2 className="text-xl font-semibold tracking-tight text-neutral-950">
                {category.name}
              </h2>

              {category.description && (
                <p className="mt-1 text-sm text-neutral-500">
                  {category.description}
                </p>
              )}
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              {categoryItems.map((item) => (
                <MenuItemCard
                  key={item.id}
                  item={item}
                  currency={currency}
                  onSelect={onSelectItem}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
