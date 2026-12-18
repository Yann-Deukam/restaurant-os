
"use client";

import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";

interface Restaurant {
  id: string;
  name: string;
  slug: string;
  default_currency: string;
}

interface MenuCategory {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
}

interface ModifierOption {
  id: string;
  name: string;
  price_adjustment: number | string;
  display_order: number;
}

interface ModifierGroup {
  id: string;
  name: string;
  selection_type: "single" | "multiple";
  min_selections: number;
  max_selections: number | null;
  is_required: boolean;
  display_order: number;
  options: ModifierOption[];
}

interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  price: number | string;
  currency: string;
  preparation_time_minutes: number | null;
  is_available: boolean;
  display_order: number;
  modifier_groups: ModifierGroup[];
}

interface SelectedModifierGroup {
  groupId: string;
  groupName: string;
  options: {
    id: string;
    name: string;
    unitPrice: number;
  }[];
}

interface CartLine {
  key: string;
  item: MenuItem;
  quantity: number;
  selectedModifiers: SelectedModifierGroup[];
  note: string;
  unitPrice: number;
}

interface Props {
  restaurant: Restaurant;
  categories: MenuCategory[];
  items: MenuItem[];
}

function formatPrice(
  price: number | string,
  currency?: string | null,
) {
  const safeCurrency = currency?.trim().toUpperCase() || "XAF";

  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: safeCurrency,
    maximumFractionDigits: 0,
  }).format(Number(price));
}

export default function PublicMenuClient({
  restaurant,
  categories,
  items,
}: Props) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [isCartExpanded, setIsCartExpanded] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [selectedModifiers, setSelectedModifiers] = useState<
    Record<string, string[]>
  >({});
  const [itemNote, setItemNote] = useState("");
  const [itemQuantity, setItemQuantity] = useState(1);
  const [customizationError, setCustomizationError] = useState("");

  const currency =
    restaurant.default_currency ||
    items.find((item) => item.currency)?.currency ||
    "XAF";

  const availableItems = items.filter((item) => item.is_available);

  const cartItems = cart.filter((line) => line.quantity > 0);

  const totalQuantity = cartItems.reduce(
    (total, line) => total + line.quantity,
    0,
  );

  const totalPrice = cartItems.reduce(
    (total, line) => total + line.unitPrice * line.quantity,
    0,
  );

  const customizationTotal = useMemo(() => {
    if (!selectedItem) return 0;

    const basePrice = Number(selectedItem.price);

    const supplements = selectedItem.modifier_groups.reduce(
      (total, group) => {
        const selectedIds = selectedModifiers[group.id] ?? [];

        const optionsTotal = group.options
          .filter((option) => selectedIds.includes(option.id))
          .reduce(
            (sum, option) => sum + Number(option.price_adjustment),
            0,
          );

        return total + optionsTotal;
      },
      0,
    );

    return basePrice + supplements;
  }, [selectedItem, selectedModifiers]);

  function openCustomization(item: MenuItem) {
    setSelectedItem(item);
    setSelectedModifiers({});
    setItemNote("");
    setItemQuantity(1);
    setCustomizationError("");
  }

  function closeCustomization() {
    setSelectedItem(null);
    setSelectedModifiers({});
    setItemNote("");
    setItemQuantity(1);
    setCustomizationError("");
  }

  function toggleModifier(group: ModifierGroup, optionId: string) {
    setCustomizationError("");

    setSelectedModifiers((current) => {
      const currentSelection = current[group.id] ?? [];

      if (group.selection_type === "single") {
        return {
          ...current,
          [group.id]:
            currentSelection[0] === optionId ? [] : [optionId],
        };
      }

      const alreadySelected = currentSelection.includes(optionId);

      if (alreadySelected) {
        return {
          ...current,
          [group.id]: currentSelection.filter((id) => id !== optionId),
        };
      }

      if (
        group.max_selections !== null &&
        currentSelection.length >= group.max_selections
      ) {
        return current;
      }

      return {
        ...current,
        [group.id]: [...currentSelection, optionId],
      };
    });
  }

  function addCustomizedItem() {
    if (!selectedItem) return;

    for (const group of selectedItem.modifier_groups) {
      const selectionCount = (selectedModifiers[group.id] ?? []).length;

      if (selectionCount < group.min_selections) {
        setCustomizationError(
          `Veuillez sélectionner au moins ${group.min_selections} option(s) dans « ${group.name} ».`,
        );
        return;
      }

      if (
        group.max_selections !== null &&
        selectionCount > group.max_selections
      ) {
        setCustomizationError(
          `Vous pouvez sélectionner au maximum ${group.max_selections} option(s) dans « ${group.name} ».`,
        );
        return;
      }
    }

    const selectedGroups: SelectedModifierGroup[] =
      selectedItem.modifier_groups
        .map((group) => {
          const selectedIds = selectedModifiers[group.id] ?? [];

          const options = group.options
            .filter((option) => selectedIds.includes(option.id))
            .map((option) => ({
              id: option.id,
              name: option.name,
              unitPrice: Number(option.price_adjustment),
            }));

          return {
            groupId: group.id,
            groupName: group.name,
            options,
          };
        })
        .filter((group) => group.options.length > 0);

    const unitPrice =
      Number(selectedItem.price) +
      selectedGroups.reduce(
        (total, group) =>
          total +
          group.options.reduce(
            (sum, option) => sum + option.unitPrice,
            0,
          ),
        0,
      );

    const note = itemNote.trim();

    // Identical configurations are grouped into one cart line.
    const key = JSON.stringify({
      itemId: selectedItem.id,
      selections: selectedGroups
        .map((group) => ({
          groupId: group.groupId,
          optionIds: group.options.map((option) => option.id).sort(),
        }))
        .sort((a, b) => a.groupId.localeCompare(b.groupId)),
      note,
    });

    setCart((current) => {
      const existingLine = current.find((line) => line.key === key);

      if (existingLine) {
        return current.map((line) =>
          line.key === key
            ? { ...line, quantity: line.quantity + itemQuantity }
            : line,
        );
      }

      return [
        ...current,
        {
          key,
          item: selectedItem,
          quantity: itemQuantity,
          selectedModifiers: selectedGroups,
          note,
          unitPrice,
        },
      ];
    });

    closeCustomization();
  }

  function updateQuantity(key: string, change: number) {
    setCart((current) =>
      current
        .map((line) =>
          line.key === key
            ? { ...line, quantity: line.quantity + change }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
  }

  function removeCartLine(key: string) {
    setCart((current) => current.filter((line) => line.key !== key));
  }

  return (
    <main className="min-h-dvh bg-[#FAF9F6] pb-32 text-[#22221F]">
      <header className="bg-white px-5 py-10 text-center">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
          Notre carte
        </p>

        <h1 className="text-3xl font-semibold tracking-tight">
          {restaurant.name}
        </h1>

        <p className="mt-3 text-sm text-neutral-500">
          Découvrez notre sélection et nos spécialités.
        </p>
      </header>

      <nav className="sticky top-0 z-20 overflow-x-auto border-b border-neutral-200 bg-[#FAF9F6]/95 px-4 py-3 backdrop-blur">
        <div className="flex w-max gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory(null)}
            className={`rounded-full border px-4 py-2 text-sm transition ${
              activeCategory === null
                ? "border-neutral-900 bg-neutral-900 text-white"
                : "border-neutral-200 hover:border-neutral-900"
            }`}
          >
            Tout
          </button>

          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setActiveCategory(category.id)}
              className={`rounded-full border px-4 py-2 text-sm transition ${
                activeCategory === category.id
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : "border-neutral-200 hover:border-neutral-900"
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>
      </nav>

      <div className="mx-auto max-w-5xl space-y-10 px-4 py-8">
        {categories
          .filter(
            (category) =>
              activeCategory === null || category.id === activeCategory,
          )
          .map((category) => {
            const categoryItems = availableItems
              .filter((item) => item.category_id === category.id)
              .concat(
                items.filter(
                  (item) =>
                    item.category_id === category.id && !item.is_available,
                ),
              )
              .sort((a, b) => a.display_order - b.display_order);

            if (categoryItems.length === 0) return null;

            return (
              <section
                key={category.id}
                id={`category-${category.id}`}
                className="scroll-mt-24"
              >
                <div className="mb-5">
                  <h2 className="text-xl font-semibold">{category.name}</h2>

                  {category.description && (
                    <p className="mt-1 text-sm text-neutral-500">
                      {category.description}
                    </p>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {categoryItems.map((item) => (
                    <article
                      key={item.id}
                      className={`flex gap-4 rounded-xl border border-neutral-200 bg-white p-3 ${
                        !item.is_available ? "opacity-55" : ""
                      }`}
                    >
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="h-24 w-24 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-xs text-neutral-400">
                          Photo
                        </div>
                      )}

                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="min-w-0 wrap-break-word text-sm font-semibold leading-snug">
                            {item.name}
                          </h3>

                          <span className="shrink-0 text-sm font-semibold">
                            {formatPrice(item.price, item.currency)}
                          </span>
                        </div>

                        {item.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-neutral-500">
                            {item.description}
                          </p>
                        )}

                        <div className="mt-auto flex items-center justify-between pt-3">
                          {item.preparation_time_minutes && (
                            <span className="flex items-center gap-1 text-xs text-neutral-400">
                              <Clock size={13} />
                              {item.preparation_time_minutes} min
                            </span>
                          )}

                          {item.is_available ? (
                            <button
                              type="button"
                              onClick={() => openCustomization(item)}
                              className="ml-auto rounded-full bg-neutral-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-neutral-700"
                            >
                              Ajouter
                            </button>
                          ) : (
                            <span className="ml-auto text-xs font-medium text-neutral-500">
                              Indisponible
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
      </div>

      {/* Product customization modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
          onClick={closeCustomization}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="customization-title"
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
              <div>
                <p className="text-xs text-neutral-500">Personnalisation</p>
                <h2
                  id="customization-title"
                  className="font-semibold"
                >
                  {selectedItem.name}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeCustomization}
                aria-label="Fermer"
                className="rounded-full p-2 transition hover:bg-neutral-100"
              >
                <X size={19} />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              {selectedItem.image_url && (
                <img
                  src={selectedItem.image_url}
                  alt={selectedItem.name}
                  className="h-40 w-full rounded-xl object-cover"
                />
              )}

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{selectedItem.name}</h3>
                  {selectedItem.description && (
                    <p className="mt-1 text-sm text-neutral-500">
                      {selectedItem.description}
                    </p>
                  )}
                </div>

                <span className="shrink-0 font-semibold">
                  {formatPrice(selectedItem.price, selectedItem.currency)}
                </span>
              </div>

              {selectedItem.modifier_groups.map((group) => (
                <div key={group.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold">
                        {group.name}
                      </h3>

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
                                  toggleModifier(group, option.id)
                                }
                                className="h-4 w-4 accent-neutral-900"
                              />

                              <span className="text-sm">
                                {option.name}
                              </span>
                            </span>

                            <span className="shrink-0 text-sm text-neutral-500">
                              {Number(option.price_adjustment) > 0
                                ? `+ ${formatPrice(
                                    option.price_adjustment,
                                    currency,
                                  )}`
                                : formatPrice(
                                    option.price_adjustment,
                                    currency,
                                  )}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}

              <div className="space-y-2">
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
                  onChange={(event) => setItemNote(event.target.value)}
                  placeholder="Ex. Remplacer les plantains par des frites..."
                  rows={3}
                  maxLength={500}
                  className="w-full resize-none rounded-lg border border-neutral-200 px-3 py-3 text-sm outline-none transition placeholder:text-neutral-400 focus:border-neutral-900"
                />

                <p className="text-right text-xs text-neutral-400">
                  {itemNote.length}/500
                </p>
              </div>

              {customizationError && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                >
                  {customizationError}
                </p>
              )}
            </div>

            <div className="border-t border-neutral-100 bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm text-neutral-500">
                  Prix unitaire
                </span>
                <span className="font-semibold">
                  {formatPrice(customizationTotal, currency)}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-12 shrink-0 items-center gap-3 rounded-lg border border-neutral-200 px-3">
                  <button
                    type="button"
                    onClick={() =>
                      setItemQuantity((quantity) => Math.max(1, quantity - 1))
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
                      setItemQuantity((quantity) => quantity + 1)
                    }
                    aria-label="Augmenter la quantité"
                    className="text-neutral-600 hover:text-black"
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={addCustomizedItem}
                  className="flex h-12 flex-1 items-center justify-between gap-3 rounded-lg bg-neutral-900 px-4 text-sm font-semibold text-white transition hover:bg-neutral-700"
                >
                  <span>Ajouter au panier</span>
                  <span className="tabular-nums">
                    {formatPrice(customizationTotal * itemQuantity, currency)}
                  </span>
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Cart */}
      {totalQuantity > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3">
          <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_-8px_40px_rgba(0,0,0,0.10)]">
            {isCartExpanded && (
              <div className="max-h-[min(55dvh,480px)] overflow-y-auto overscroll-contain">
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-neutral-100 bg-white px-5 py-4">
                  <div>
                    <h2 className="font-semibold">Votre panier</h2>
                    <p className="text-xs text-neutral-500">
                      {totalQuantity} article{totalQuantity > 1 ? "s" : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setCart([])}
                      className="text-xs font-medium text-red-600 hover:text-red-800"
                    >
                      Tout effacer
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsCartExpanded(false)}
                      aria-label="Réduire le panier"
                      className="rounded-full p-2 hover:bg-neutral-100"
                    >
                      <ChevronDown size={19} />
                    </button>
                  </div>
                </div>

                <div className="space-y-5 p-5">
                  {cartItems.map((line) => (
                    <div
                      key={line.key}
                      className="flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="wrap-break-word text-sm font-medium">
                          {line.item.name}
                        </p>

                        {line.selectedModifiers.map((group) => (
                          <p
                            key={group.groupId}
                            className="mt-1 text-xs text-neutral-500"
                          >
                            {group.options.map((option) => option.name).join(", ")}
                          </p>
                        ))}

                        {line.note && (
                          <p className="mt-1 wrap-break-word text-xs italic text-neutral-400">
                            Note : {line.note}
                          </p>
                        )}

                        <p className="mt-1 text-xs text-neutral-500">
                          {formatPrice(line.unitPrice, currency)} / unité
                        </p>

                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateQuantity(line.key, -1)}
                            aria-label={`Diminuer la quantité de ${line.item.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-full border border-neutral-200 hover:bg-neutral-100"
                          >
                            <Minus size={13} />
                          </button>

                          <span className="w-5 text-center text-sm font-semibold tabular-nums">
                            {line.quantity}
                          </span>

                          <button
                            type="button"
                            onClick={() => updateQuantity(line.key, 1)}
                            aria-label={`Augmenter la quantité de ${line.item.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-full border border-neutral-200 hover:bg-neutral-100"
                          >
                            <Plus size={13} />
                          </button>

                          <button
                            type="button"
                            onClick={() => removeCartLine(line.key)}
                            aria-label={`Supprimer ${line.item.name} du panier`}
                            className="ml-1 flex h-7 w-7 items-center justify-center rounded-full text-red-600 transition hover:bg-red-50"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      <p className="shrink-0 text-right text-sm font-semibold">
                        {formatPrice(
                          line.unitPrice * line.quantity,
                          currency,
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t border-neutral-100 bg-white p-4">
              <button
                type="button"
                onClick={() => setIsCartExpanded((expanded) => !expanded)}
                className="flex w-full items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2 text-left">
                  <ShoppingBag size={19} />

                  <div>
                    <p className="text-sm font-semibold">
                      Mon panier · {totalQuantity} article
                      {totalQuantity > 1 ? "s" : ""}
                    </p>

                    <p className="mt-1 text-xs text-neutral-500">
                      {isCartExpanded ? "Réduire le panier" : "Voir les articles"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums">
                    {formatPrice(totalPrice, currency)}
                  </span>

                  {isCartExpanded ? (
                    <ChevronDown size={19} />
                  ) : (
                    <ChevronUp size={19} />
                  )}
                </div>
              </button>

              <button
                type="button"
                disabled
                className="mt-4 w-full cursor-not-allowed rounded-xl bg-neutral-900 px-5 py-3 text-sm font-semibold text-white opacity-50"
              >
                Continuer la commande
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
