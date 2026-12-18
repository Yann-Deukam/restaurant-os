
import type { MenuCategory } from "@/lib/cart.types";

interface Props {
  categories: MenuCategory[];
  activeCategory: string | null;
  onSelect: (categoryId: string | null) => void;
}

export default function MenuCategories({
  categories,
  activeCategory,
  onSelect,
}: Props) {
  return (
    <nav
      aria-label="Catégories du menu"
      className="sticky top-0 z-20 border-b border-neutral-200 bg-[#FAF9F6]/95 px-4 py-3 backdrop-blur md:px-8"
    >
      <div className="mx-auto flex max-w-5xl gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => onSelect(null)}
          aria-pressed={activeCategory === null}
          className={`shrink-0 border px-4 py-2 text-xs font-medium transition ${
            activeCategory === null
              ? "border-neutral-900 bg-neutral-900 text-white"
              : "border-neutral-200 bg-white text-neutral-600 hover:border-neutral-900"
          }`}
        >
          Tout
        </button>

        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            onClick={() => onSelect(category.id)}
            aria-pressed={activeCategory === category.id}
            className={`shrink-0 border px-4 py-2 text-xs font-medium transition ${
              activeCategory === category.id
                ? "border-neutral-900 bg-neutral-900 text-white"
                : "border-neutral-200 bg-white text-neutral-600 hover:border-neutral-900"
            }`}
          >
            {category.name}
          </button>
        ))}
      </div>
    </nav>
  );
}
