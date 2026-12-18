
"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api/client";

type MenuItem = {
  id: string;
  name: string;
};

type ModifierOption = {
  id: string;
  name: string;
  price_adjustment: number | string;
  is_available: boolean;
  display_order: number;
};

type ModifierGroup = {
  id: string;
  name: string;
  selection_type: "single" | "multiple";
  min_selections: number;
  max_selections: number | null;
  is_required: boolean;
  is_active: boolean;
  options: ModifierOption[];
};

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string;
};

type Props = {
  restaurantId: string;
  items: MenuItem[];
  currency: string;
};

export default function ModifierManager({
  restaurantId,
  items,
  currency,
}: Props) {
  const [groups, setGroups] = useState<ModifierGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showGroupForm, setShowGroupForm] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectionType, setSelectionType] =
    useState<"single" | "multiple">("multiple");
  const [isRequired, setIsRequired] = useState(false);
  const [minSelections, setMinSelections] = useState("0");
  const [maxSelections, setMaxSelections] = useState("");

  const [optionNames, setOptionNames] = useState<Record<string, string>>({});
  const [optionPrices, setOptionPrices] = useState<Record<string, string>>({});
  const [selectedItems, setSelectedItems] = useState<
    Record<string, string>
  >({});

  const loadGroups = useCallback(async () => {
    if (!restaurantId) return;

    try {
      setLoading(true);
      setError("");

      const response = await apiRequest<ApiResponse<ModifierGroup[]>>(
        `/modifiers/restaurants/${restaurantId}/groups`,
      );

      setGroups(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de charger les suppléments.",
      );
    } finally {
      setLoading(false);
    }
  }, [restaurantId]);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  function resetGroupForm() {
    setGroupName("");
    setSelectionType("multiple");
    setIsRequired(false);
    setMinSelections("0");
    setMaxSelections("");
    setShowGroupForm(false);
  }

  async function handleCreateGroup(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const min = Number(minSelections);
    const max = maxSelections.trim() === ""
      ? null
      : Number(maxSelections);

    if (!groupName.trim()) return;

    if (
      !Number.isInteger(min) ||
      min < 0 ||
      (max !== null &&
        (!Number.isInteger(max) || max < 1 || min > max)) ||
      (isRequired && min < 1) ||
      (selectionType === "single" &&
        (min > 1 || (max !== null && max > 1)))
    ) {
      setError("Vérifiez les règles de sélection du groupe.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/modifiers/restaurants/${restaurantId}/groups`,
        {
          method: "POST",
          body: JSON.stringify({
            name: groupName.trim(),
            selectionType,
            minSelections: min,
            maxSelections: selectionType === "single" ? 1 : max,
            isRequired,
          }),
        },
      );

      resetGroupForm();
      await loadGroups();
      setSuccess("Groupe de suppléments créé.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de créer le groupe.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleAddOption(groupId: string) {
    const name = optionNames[groupId]?.trim() ?? "";
    const price = Number(optionPrices[groupId]);

    if (!name || optionPrices[groupId]?.trim() === "") {
      setError("Saisissez le nom et le prix du supplément.");
      return;
    }

    if (!Number.isSafeInteger(price) || price < 0) {
      setError("Le prix doit être un nombre entier positif ou nul.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/modifiers/restaurants/${restaurantId}/groups/${groupId}/options`,
        {
          method: "POST",
          body: JSON.stringify({
            name,
            priceAdjustment: price,
          }),
        },
      );

      setOptionNames((current) => ({ ...current, [groupId]: "" }));
      setOptionPrices((current) => ({ ...current, [groupId]: "" }));

      await loadGroups();
      setSuccess("Supplément ajouté.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'ajouter ce supplément.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleOption(
    groupId: string,
    option: ModifierOption,
  ) {
    try {
      setSaving(true);
      setError("");

      await apiRequest(
        `/modifiers/restaurants/${restaurantId}/groups/${groupId}/options/${option.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            isAvailable: !option.is_available,
          }),
        },
      );

      await loadGroups();
      setSuccess(
        option.is_available
          ? "Supplément désactivé."
          : "Supplément activé.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de modifier ce supplément.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleAttachItem(
    groupId: string,
    itemId: string,
  ) {
    if (!itemId) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/modifiers/restaurants/${restaurantId}/groups/${groupId}/items/${itemId}`,
        { method: "POST" },
      );

      setSelectedItems((current) => ({
        ...current,
        [groupId]: "",
      }));

      await loadGroups();
      setSuccess("Groupe associé au plat.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'associer ce groupe au plat.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDetachItem(
    groupId: string,
    itemId: string,
  ) {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/modifiers/restaurants/${restaurantId}/groups/${groupId}/items/${itemId}`,
        { method: "DELETE" },
      );

      await loadGroups();
      setSuccess("Groupe retiré du plat.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de retirer ce groupe du plat.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleArchiveGroup(group: ModifierGroup) {
    if (
      !window.confirm(
        `Désactiver le groupe « ${group.name} » ?`,
      )
    ) {
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/modifiers/restaurants/${restaurantId}/groups/${group.id}/archive`,
        { method: "PATCH" },
      );

      await loadGroups();
      setSuccess("Groupe désactivé.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de désactiver ce groupe.",
      );
    } finally {
      setSaving(false);
    }
  }

  function formatPrice(value: number | string) {
    return (
      new Intl.NumberFormat("fr-FR", {
        maximumFractionDigits: 0,
      }).format(Number(value)) + ` ${currency}`
    );
  }

  if (loading) {
    return (
      <section className="border border-neutral-200 bg-white p-8">
        <p className="text-sm text-neutral-500">
          Chargement des suppléments...
        </p>
      </section>
    );
  }

  return (
    <section className="mb-8">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs text-neutral-500">
            Personnalisation des commandes
          </p>
          <h3 className="mt-1 text-lg font-semibold tracking-tight">
            Suppléments et options
          </h3>
          <p className="mt-1 text-xs text-neutral-400">
            Configurez les extras que vos clients pourront ajouter à leurs plats.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowGroupForm((value) => !value)}
          className="bg-black px-4 py-3 text-sm font-medium text-white hover:bg-neutral-800"
        >
          {showGroupForm ? "Fermer" : "+ Nouveau groupe"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-3 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-xs font-semibold"
          >
            Fermer
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mb-4 border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-600"
        >
          {success}
        </div>
      )}

      {showGroupForm && (
        <form
          onSubmit={handleCreateGroup}
          className="mb-5 border border-neutral-200 bg-white p-5"
        >
          <h4 className="mb-4 text-sm font-semibold">
            Créer un groupe de suppléments
          </h4>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-2 block text-xs font-medium text-neutral-600">
                Nom du groupe *
              </label>
              <input
                value={groupName}
                onChange={(event) => setGroupName(event.target.value)}
                required
                maxLength={120}
                placeholder="Ex. : Suppléments"
                className="w-full border border-neutral-200 px-3 py-3 text-sm outline-none focus:border-neutral-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-neutral-600">
                Type de sélection
              </label>
              <select
                value={selectionType}
                onChange={(event) =>
                  setSelectionType(event.target.value as "single" | "multiple")
                }
                className="w-full border border-neutral-200 bg-white px-3 py-3 text-sm outline-none"
              >
                <option value="multiple">Plusieurs choix possibles</option>
                <option value="single">Un seul choix</option>
              </select>
            </div>

            <div className="flex items-center gap-3 border border-neutral-200 px-3 py-3">
              <input
                id="modifier-required"
                type="checkbox"
                checked={isRequired}
                onChange={(event) => {
                  setIsRequired(event.target.checked);
                  if (event.target.checked && Number(minSelections) < 1) {
                    setMinSelections("1");
                  }
                  if (!event.target.checked) {
                    setMinSelections("0");
                  }
                }}
                className="h-4 w-4 accent-black"
              />
              <label
                htmlFor="modifier-required"
                className="text-sm text-neutral-700"
              >
                Choix obligatoire
              </label>
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-neutral-600">
                Nombre minimum de choix
              </label>
              <input
                type="number"
                min="0"
                max={selectionType === "single" ? 1 : undefined}
                value={minSelections}
                onChange={(event) => setMinSelections(event.target.value)}
                className="w-full border border-neutral-200 px-3 py-3 text-sm outline-none"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-neutral-600">
                Nombre maximum de choix
              </label>
              <input
                type="number"
                min="1"
                max={selectionType === "single" ? 1 : undefined}
                disabled={selectionType === "single"}
                value={selectionType === "single" ? "1" : maxSelections}
                onChange={(event) => setMaxSelections(event.target.value)}
                placeholder="Sans limite"
                className="w-full border border-neutral-200 px-3 py-3 text-sm outline-none disabled:bg-neutral-100"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={resetGroupForm}
              className="border border-neutral-200 px-4 py-2.5 text-sm"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-black px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving ? "Création..." : "Créer le groupe"}
            </button>
          </div>
        </form>
      )}

      {groups.length === 0 ? (
        <div className="border border-dashed border-neutral-300 bg-white px-6 py-10 text-center">
          <h4 className="text-sm font-semibold">
            Aucun supplément configuré
          </h4>
          <p className="mt-2 text-xs text-neutral-500">
            Créez un groupe pour proposer des extras à vos clients.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => {
            const attachedItems = items.filter((item) =>
              group.options.length >= 0 &&
              (group as ModifierGroup & { item_ids?: string[] })
                .item_ids?.includes(item.id),
            );

            return (
              <article
                key={group.id}
                className="border border-neutral-200 bg-white"
              >
                <div className="flex flex-col justify-between gap-3 border-b border-neutral-100 p-5 sm:flex-row sm:items-center">
                  <div>
                    <h4 className="text-sm font-semibold">{group.name}</h4>
                    <p className="mt-1 text-xs text-neutral-400">
                      {group.selection_type === "single"
                        ? "Un seul choix"
                        : "Choix multiples"}
                      {" · "}
                      {group.is_required ? "Obligatoire" : "Facultatif"}
                      {" · "}
                      {group.options.length} option(s)
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleArchiveGroup(group)}
                    disabled={saving}
                    className="self-start px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 sm:self-auto"
                  >
                    Désactiver le groupe
                  </button>
                </div>

                <div className="p-5">
                  <h5 className="mb-3 text-xs font-semibold text-neutral-600">
                    Options disponibles
                  </h5>

                  {group.options.length === 0 ? (
                    <p className="mb-4 text-xs text-neutral-400">
                      Aucune option ajoutée pour le moment.
                    </p>
                  ) : (
                    <div className="mb-5 divide-y divide-neutral-100">
                      {group.options.map((option) => (
                        <div
                          key={option.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <div>
                            <p className="text-sm font-medium">
                              {option.name}
                            </p>
                            <p className="mt-1 text-xs text-neutral-400">
                              +{formatPrice(option.price_adjustment)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleToggleOption(group.id, option)
                            }
                            disabled={saving}
                            className={`border px-3 py-2 text-xs font-medium disabled:opacity-50 ${
                              option.is_available
                                ? "border-neutral-200 text-neutral-700"
                                : "border-red-200 text-red-600"
                            }`}
                          >
                            {option.is_available ? "Activé" : "Désactivé"}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      handleAddOption(group.id);
                    }}
                    className="grid gap-2 border-t border-neutral-100 pt-4 sm:grid-cols-[1fr_150px_auto]"
                  >
                    <input
                      value={optionNames[group.id] ?? ""}
                      onChange={(event) =>
                        setOptionNames((current) => ({
                          ...current,
                          [group.id]: event.target.value,
                        }))
                      }
                      placeholder="Nom du supplément"
                      maxLength={120}
                      required
                      className="min-w-0 border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-neutral-500"
                    />

                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={optionPrices[group.id] ?? ""}
                      onChange={(event) =>
                        setOptionPrices((current) => ({
                          ...current,
                          [group.id]: event.target.value,
                        }))
                      }
                      placeholder={`Prix (${currency})`}
                      required
                      className="min-w-0 border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-neutral-500"
                    />

                    <button
                      type="submit"
                      disabled={saving}
                      className="bg-neutral-900 px-4 py-2.5 text-xs font-medium text-white hover:bg-black disabled:opacity-50"
                    >
                      Ajouter
                    </button>
                  </form>

                  <div className="mt-5 border-t border-neutral-100 pt-4">
                    <h5 className="mb-3 text-xs font-semibold text-neutral-600">
                      Associer ce groupe à un plat
                    </h5>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <select
                        value={selectedItems[group.id] ?? ""}
                        onChange={(event) =>
                          setSelectedItems((current) => ({
                            ...current,
                            [group.id]: event.target.value,
                          }))
                        }
                        className="min-w-0 flex-1 border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none"
                      >
                        <option value="">Choisir un plat...</option>
                        {items.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={saving || !selectedItems[group.id]}
                        onClick={() =>
                          handleAttachItem(
                            group.id,
                            selectedItems[group.id]!,
                          )
                        }
                        className="border border-neutral-300 px-4 py-2.5 text-xs font-medium hover:bg-neutral-50 disabled:opacity-40"
                      >
                        Associer
                      </button>
                    </div>

                    <p className="mt-2 text-xs text-neutral-400">
                      L'association sera visible sur le menu public du plat.
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
