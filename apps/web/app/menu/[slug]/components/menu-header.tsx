
import type { Restaurant } from "@/lib/cart.types";

interface Props {
  restaurant: Restaurant;
}

export default function MenuHeader({ restaurant }: Props) {
  return (
    <header className="border-b border-neutral-200 bg-white px-5 py-8 md:px-8 md:py-10">
      <div className="mx-auto max-w-5xl">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
          Notre carte
        </p>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-neutral-950 md:text-4xl">
              {restaurant.name}
            </h1>

            <p className="mt-2 max-w-lg text-sm leading-relaxed text-neutral-500">
              Découvrez notre sélection de plats et nos spécialités.
            </p>
          </div>

          <span className="border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-500">
            Menu officiel
          </span>
        </div>
      </div>
    </header>
  );
}
