
import { Clock, Plus } from "lucide-react";
import type { MenuItem } from "@/lib/cart.types";
import { formatPrice } from "@/lib/cart.utils";

interface Props {
  item: MenuItem;
  currency: string;
  onSelect: (item: MenuItem) => void;
}

export default function MenuItemCard({
  item,
  currency,
  onSelect,
}: Props) {
  return (
    <article
      className={`group flex gap-4 border border-neutral-200 bg-white p-3 transition hover:border-neutral-400 ${
        !item.is_available ? "opacity-55" : ""
      }`}
    >
      {item.image_url ? (
        <img
          src={item.image_url}
          alt={item.name}
          loading="lazy"
          className="h-24 w-24 shrink-0 object-cover sm:h-28 sm:w-28"
        />
      ) : (
        <div className="flex h-24 w-24 shrink-0 items-center justify-center bg-neutral-100 text-[10px] uppercase tracking-wider text-neutral-400 sm:h-28 sm:w-28">
          Photo
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 text-sm font-semibold leading-snug text-neutral-900">
            {item.name}
          </h3>

          <span className="shrink-0 text-sm font-semibold tabular-nums">
            {formatPrice(item.price, item.currency || currency)}
          </span>
        </div>

        {item.description && (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-500">
            {item.description}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          {item.preparation_time_minutes ? (
            <span className="flex items-center gap-1 text-[11px] text-neutral-400">
              <Clock size={13} />
              {item.preparation_time_minutes} min
            </span>
          ) : (
            <span />
          )}

          {item.is_available ? (
            <button
              type="button"
              onClick={() => onSelect(item)}
              className="flex h-8 items-center gap-2 bg-neutral-900 px-3 text-xs font-medium text-white transition hover:bg-neutral-700"
            >
              <Plus size={14} />
              Ajouter
            </button>
          ) : (
            <span className="text-[11px] font-medium text-neutral-500">
              Indisponible
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
