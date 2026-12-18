
"use client";

import { Minus, Plus, X } from "lucide-react";
import type {
  MenuItem,
  ModifierGroup,
} from "@/lib/cart.types";
import { formatPrice } from "@/lib/cart.utils";

interface Props {
  item: MenuItem;
  currency: string;
  selectedModifiers: Record<string, string[]>;
  itemNote: string;
  itemQuantity: number;
  total: number;
  error: string;
  onToggleModifier: (group: ModifierGroup, optionId: string) => void;
  onNoteChange: (note: string) => void;
  onQuantityChange: (quantity: number) => void;
  onClose: () => void;
  onAdd: () => void;
}

export default function MenuItemCustomization({
  item,
  currency,
  selectedModifiers,
  itemNote,
  itemQuantity,
  total,
  error,
  onToggleModifier,
  onNoteChange,
  onQuantityChange,
  onClose,
  onAdd,
}: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="customization-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
          <div>
            <p className="text-xs text-neutral-500">Personnalisation</p>
            <h2 id="customization-title" className="font-semibold">
              {item.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 transition hover:bg-neutral-100"
          >
            <X size={19} />
          </button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {item.image_url && (
            <img
              src={item.image_url}
              alt={item.name}
              className="h-40 w-full object-cover"
            />
          )}

          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold">{item.name}</h3>
              {item.description && (
                <p className="mt-1 text-sm text-neutral-500">
                  {item.description}
                </p>
              )}
            </div>

            <span className="shrink-0 font-semibold">
              {formatPrice(item.price, currency)}
            </span>
          </div>

          {item.modifier_groups.map((group) => (
            <section key={group.id} className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold">{group.name}</h3>
                  <p className="mt-1 text-xs text-neutral-500">
                    {group.is_required ? "Obligatoire" : "Facultatif"}
                    {group.selection_type === "multiple"
                      ? " · Plusieurs choix possibles"
                      : " · Un seul choix"}
                  </p>
                </div>

                {group.max_selections !== null && (
                  <span className="shrink-0 text-xs text-neutral-400">
                    Max. {group.max_selections}
                  </span>
                )}
              </div>

              {group.options.length === 0 ? (
                <p className="text-xs text-neutral-400">
                  Aucune option disponible pour le moment.
                </p>
              ) : (
                <div className="divide-y divide-neutral-100 border-y border-neutral-100">
                  {group.options.map((option) => {
                    const checked = (
                      selectedModifiers[group.id] ?? []
                    ).includes(option.id);

                    return (
                      <label
                        key={option.id}
                        className="flex cursor-pointer items-center justify-between gap-3 py-3"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <input
                            type={
                              group.selection_type === "single"
                                ? "radio"
                                : "checkbox"
                            }
                            name={`modifier-${group.id}`}
                            checked={checked}
                            onChange={() =>
                              onToggleModifier(group, option.id)
                            }
                            className="h-4 w-4 accent-neutral-900"
                          />

                          <span className="text-sm">{option.name}</span>
                        </span>

                        <span className="shrink-0 text-sm text-neutral-500">
                          {Number(option.price_adjustment) > 0
                            ? `+ ${formatPrice(option.price_adjustment, currency)}`
                            : formatPrice(option.price_adjustment, currency)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </section>
          ))}

          <section className="space-y-2">
            <label
              htmlFor="item-note"
              className="text-sm font-semibold"
            >
              Instructions particulières
              <span className="ml-2 font-normal text-neutral-400">
                (facultatif)
              </span>
            </label>

            <textarea
              id="item-note"
              value={itemNote}
              onChange={(event) => onNoteChange(event.target.value)}
              placeholder="Ex. Remplacer les plantains par des frites..."
              rows={3}
              maxLength={500}
              className="w-full resize-none border border-neutral-200 px-3 py-3 text-sm outline-none transition placeholder:text-neutral-400 focus:border-neutral-900"
            />

            <p className="text-right text-xs text-neutral-400">
              {itemNote.length}/500
            </p>
          </section>

          {error && (
            <p
              role="alert"
              className="bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}
        </div>

        <footer className="border-t border-neutral-100 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm text-neutral-500">
              Prix unitaire
            </span>
            <span className="font-semibold">
              {formatPrice(total, currency)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-12 shrink-0 items-center gap-3 border border-neutral-200 px-3">
              <button
                type="button"
                onClick={() =>
                  onQuantityChange(Math.max(1, itemQuantity - 1))
                }
                aria-label="Diminuer la quantité"
                className="text-neutral-600 hover:text-black"
              >
                <Minus size={16} />
              </button>

              <span className="w-5 text-center text-sm font-semibold tabular-nums">
                {itemQuantity}
              </span>

              <button
                type="button"
                onClick={() =>
                  onQuantityChange(Math.min(99, itemQuantity + 1))
                }
                aria-label="Augmenter la quantité"
                className="text-neutral-600 hover:text-black"
              >
                <Plus size={16} />
              </button>
            </div>

            <button
              type="button"
              onClick={onAdd}
              className="flex h-12 flex-1 items-center justify-between gap-3 bg-neutral-900 px-4 text-sm font-semibold text-white transition hover:bg-neutral-700"
            >
              <span>Ajouter à la facture</span>
              <span className="tabular-nums">
                {formatPrice(total * itemQuantity, currency)}
              </span>
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
