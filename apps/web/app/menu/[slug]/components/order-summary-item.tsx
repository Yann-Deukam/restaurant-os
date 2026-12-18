
import { Minus, Plus, Trash2 } from "lucide-react";
import type { CartLine } from "@/lib/cart.types";
import { formatPrice } from "@/lib/cart.utils";

interface Props {
  line: CartLine;
  currency: string;
  onUpdateQuantity: (key: string, change: number) => void;
  onRemove: (key: string) => void;
}

export default function OrderSummaryItem({
  line,
  currency,
  onUpdateQuantity,
  onRemove,
}: Props) {
  return (
    <article className="border-b border-neutral-100 py-4 last:border-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold leading-snug">
            {line.item.name}
          </h3>

          {line.selectedModifiers.length > 0 && (
            <div className="mt-1.5 space-y-1">
              {line.selectedModifiers.map((group) => (
                <p
                  key={group.groupId}
                  className="text-xs leading-relaxed text-neutral-500"
                >
                  {group.options.map((option) => option.name).join(", ")}
                </p>
              ))}
            </div>
          )}

          {line.note && (
            <p className="mt-1.5 text-xs italic text-neutral-400">
              Note : {line.note}
            </p>
          )}
        </div>

        <p className="shrink-0 text-sm font-semibold tabular-nums">
          {formatPrice(line.unitPrice * line.quantity, currency)}
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-neutral-400">
          {formatPrice(line.unitPrice, currency)} / unité
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onUpdateQuantity(line.key, -1)}
            aria-label={`Diminuer ${line.item.name}`}
            className="flex h-7 w-7 items-center justify-center border border-neutral-200 transition hover:bg-neutral-100"
          >
            <Minus size={13} />
          </button>

          <span className="w-5 text-center text-sm font-semibold tabular-nums">
            {line.quantity}
          </span>

          <button
            type="button"
            onClick={() => onUpdateQuantity(line.key, 1)}
            aria-label={`Augmenter ${line.item.name}`}
            className="flex h-7 w-7 items-center justify-center border border-neutral-200 transition hover:bg-neutral-100"
          >
            <Plus size={13} />
          </button>

          <button
            type="button"
            onClick={() => onRemove(line.key)}
            aria-label={`Supprimer ${line.item.name}`}
            className="ml-1 flex h-7 w-7 items-center justify-center text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </article>
  );
}
