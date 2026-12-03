
"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import { apiRequest } from "@/lib/api/client";

type Restaurant = {
  id: string;
  name: string;
  slug: string;
  currency: string;
  timezone: string;
  status: string;
};

type Organization = {
  id: string;
  name: string;
  slug: string;
  role: string;
  restaurants: Restaurant[];
};

type OrganizationsResponse = {
  success: boolean;
  data: Organization[];
};

type MenuCategory = {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
};

type MenuItem = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  price: number;
  currency: string;
  preparation_time_minutes: number | null;
  is_available: boolean;
  is_active: boolean;
  display_order: number;
};

type RestaurantMenu = {
  id: string;
  restaurant_id: string;
  restaurant_name: string;
  restaurant_slug: string;
  currency: string;
  is_published: boolean;
  published_at: string | null;
  categories: MenuCategory[];
  items: MenuItem[];
};

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string;
};

export default function MenuClient() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [restaurantId, setRestaurantId] = useState("");

  const [menu, setMenu] = useState<RestaurantMenu | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(true);
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showItemForm, setShowItemForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [categoryName, setCategoryName] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");

  const [itemName, setItemName] = useState("");
  const [itemDescription, setItemDescription] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [itemCategoryId, setItemCategoryId] = useState("");
  const [itemPreparationTime, setItemPreparationTime] = useState("");

  const selectedOrganization = organizations.find(
    (organization) => organization.id === organizationId,
  );

  const selectedRestaurant = selectedOrganization?.restaurants.find(
    (restaurant) => restaurant.id === restaurantId,
  );

  // 1. Charger les organisations et leurs restaurants.
  useEffect(() => {
    let mounted = true;

    async function loadWorkspace() {
      try {
        setLoadingWorkspace(true);
        setError("");

        const response =
          await apiRequest<OrganizationsResponse>("/organizations/me");

        if (!mounted) return;

        setOrganizations(response.data);

        if (response.data.length === 0) {
          setError("Aucune organisation n'est associée à votre compte.");
          return;
        }

        const firstOrganization = response.data[0];

        if (!firstOrganization) return;

        const firstRestaurant =
          firstOrganization.restaurants.find(
            (restaurant) => restaurant.status === "active",
          ) ?? firstOrganization.restaurants[0];

        setOrganizationId(firstOrganization.id);
        setRestaurantId(firstRestaurant?.id ?? "");
      } catch (err) {
        if (!mounted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Impossible de charger votre espace de travail.",
        );
      } finally {
        if (mounted) setLoadingWorkspace(false);
      }
    }

    loadWorkspace();

    return () => {
      mounted = false;
    };
  }, []);

  // 2. Charger le menu lorsque le restaurant sélectionné change.
  const loadMenu = useCallback(async () => {
    if (!restaurantId) {
      setMenu(null);
      return;
    }

    try {
      setLoadingMenu(true);
      setError("");
      setSuccess("");

      const response = await apiRequest<ApiResponse<RestaurantMenu>>(
        `/menus/restaurants/${restaurantId}`,
      );

      setMenu(response.data);

      // Préselectionner la première catégorie dans le formulaire d'article.
      if (response.data.categories.length > 0) {
        setItemCategoryId((current) =>
          current || response.data.categories[0].id,
        );
      }
    } catch (err) {
      setMenu(null);
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de charger le menu.",
      );
    } finally {
      setLoadingMenu(false);
    }
  }, [restaurantId]);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  // 3. Changer d'organisation et sélectionner son premier restaurant.
  function handleOrganizationChange(id: string) {
    const organization = organizations.find((item) => item.id === id);

    setOrganizationId(id);

    const restaurant =
      organization?.restaurants.find(
        (item) => item.status === "active",
      ) ?? organization?.restaurants[0];

    setRestaurantId(restaurant?.id ?? "");
    setMenu(null);
  }

  // 4. Créer une catégorie.
  async function handleCreateCategory(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!restaurantId || !categoryName.trim()) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/menus/restaurants/${restaurantId}/categories`,
        {
          method: "POST",
          body: JSON.stringify({
            name: categoryName.trim(),
            description: categoryDescription.trim() || undefined,
          }),
        },
      );

      setCategoryName("");
      setCategoryDescription("");
      setShowCategoryForm(false);

      await loadMenu();
      setSuccess("Catégorie créée avec succès.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de créer la catégorie.",
      );
    } finally {
      setSaving(false);
    }
  }

  // 5. Créer un article.
  async function handleCreateItem(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const price = Number(itemPrice);
    const preparationTime = itemPreparationTime
      ? Number(itemPreparationTime)
      : undefined;

    if (
      !restaurantId ||
      !itemCategoryId ||
      !itemName.trim() ||
      !itemPrice ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      setError("Vérifiez le nom, la catégorie et le prix de l'article.");
      return;
    }

    if (
      preparationTime !== undefined &&
      (!Number.isInteger(preparationTime) || preparationTime < 0)
    ) {
      setError("Le temps de préparation doit être un nombre entier positif.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/menus/restaurants/${restaurantId}/items`,
        {
          method: "POST",
          body: JSON.stringify({
            categoryId: itemCategoryId,
            name: itemName.trim(),
            description: itemDescription.trim() || undefined,
            price,
            preparationTimeMinutes: preparationTime,
          }),
        },
      );

      setItemName("");
      setItemDescription("");
      setItemPrice("");
      setItemPreparationTime("");
      setShowItemForm(false);

      await loadMenu();
      setSuccess("Article ajouté au menu avec succès.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'ajouter l'article.",
      );
    } finally {
      setSaving(false);
    }
  }

  // 6. Publier ou dépublier le menu.
  async function handlePublicationChange() {
    if (!restaurantId || !menu) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/menus/restaurants/${restaurantId}/publication`,
        {
          method: "PATCH",
          body: JSON.stringify({
            isPublished: !menu.is_published,
          }),
        },
      );

      await loadMenu();

      setSuccess(
        menu.is_published
          ? "Le menu a été dépublié."
          : "Le menu est maintenant publié.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de modifier la publication.",
      );
    } finally {
      setSaving(false);
    }
  }

  function formatPrice(price: number, currency: string) {
    return new Intl.NumberFormat("fr-FR", {
      maximumFractionDigits: 0,
    }).format(Number(price)) + ` ${currency}`;
  }

  // État de chargement initial.
  if (loadingWorkspace) {
    return (
      <main className="flex h-dvh items-center justify-center bg-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-7 w-7 animate-spin rounded-full border-2 border-neutral-200 border-t-black" />
          <p className="text-sm text-neutral-500">
            Chargement de votre espace...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-[#F7F7F6] text-neutral-900 lg:flex-row">
      <DashboardSidebar
        organizationName={selectedOrganization?.name}
        organizationRole={selectedOrganization?.role}
      />

      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* En-tête */}
        <header className="flex min-h-19 shrink-0 items-center justify-between gap-4 border-b border-neutral-200 bg-white px-5 sm:px-8">
          <div className="min-w-0">
            <p className="text-xs text-neutral-500">
              {selectedOrganization?.name ?? "Restaurant OS"}
            </p>
            <h1 className="truncate text-lg font-semibold tracking-tight">
              Menu numérique
            </h1>
          </div>

          {organizations.length > 1 && (
            <select
              value={organizationId}
              onChange={(event) =>
                handleOrganizationChange(event.target.value)
              }
              className="max-w-40 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs outline-none sm:max-w-60"
            >
              {organizations.map((organization) => (
                <option key={organization.id} value={organization.id}>
                  {organization.name}
                </option>
              ))}
            </select>
          )}
        </header>

        {/* Contenu */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8">
          <div className="mx-auto max-w-350">
            {error && (
              <div
                role="alert"
                className="mb-5 flex items-center justify-between gap-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <span>{error}</span>
                <button
                  onClick={() => setError("")}
                  className="shrink-0 text-xs font-semibold"
                >
                  Fermer
                </button>
              </div>
            )}

            {success && (
              <div
                role="status"
                className="mb-5 border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-700"
              >
                {success}
              </div>
            )}

            {/* Sélection du restaurant */}
            <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm text-neutral-500">
                  Gérez les catégories et les articles visibles par vos clients.
                </p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight">
                  Votre carte
                </h2>
              </div>

              {selectedOrganization &&
                selectedOrganization.restaurants.length > 0 && (
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="restaurant-select"
                      className="text-xs text-neutral-400"
                    >
                      Restaurant
                    </label>
                    <select
                      id="restaurant-select"
                      value={restaurantId}
                      onChange={(event) => {
                        setRestaurantId(event.target.value);
                        setMenu(null);
                      }}
                      className="max-w-60 rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-neutral-400"
                    >
                      {selectedOrganization.restaurants.map((restaurant) => (
                        <option key={restaurant.id} value={restaurant.id}>
                          {restaurant.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
            </div>

            {!selectedRestaurant ? (
              <div className="border border-dashed border-neutral-300 bg-white p-10 text-center">
                <h3 className="font-semibold">
                  Aucun restaurant disponible
                </h3>
                <p className="mt-2 text-sm text-neutral-500">
                  Créez un restaurant avant de configurer son menu.
                </p>
              </div>
            ) : loadingMenu ? (
              <div className="flex min-h-64 items-center justify-center bg-white">
                <div className="text-center">
                  <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-neutral-200 border-t-black" />
                  <p className="text-sm text-neutral-500">
                    Chargement du menu...
                  </p>
                </div>
              </div>
            ) : menu ? (
              <>
                {/* Informations et publication */}
                <section className="mb-6 border border-neutral-200 bg-white p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold">
                          {menu.restaurant_name}
                        </h3>
                        <span
                          className={`px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${
                            menu.is_published
                              ? "bg-neutral-950 text-white"
                              : "bg-neutral-100 text-neutral-500"
                          }`}
                        >
                          {menu.is_published ? "Publié" : "Brouillon"}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-neutral-500">
                        {menu.categories.length} catégorie(s) ·{" "}
                        {menu.items.length} article(s) · {menu.currency}
                      </p>

                      <p className="mt-2 text-xs text-neutral-400">
                        Adresse publique : /menu/{menu.restaurant_slug}
                      </p>
                    </div>

                    <button
                      onClick={handlePublicationChange}
                      disabled={saving}
                      className={`px-5 py-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                        menu.is_published
                          ? "border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50"
                          : "bg-black text-white hover:bg-neutral-800"
                      }`}
                    >
                      {saving
                        ? "Traitement..."
                        : menu.is_published
                          ? "Dépublier le menu"
                          : "Publier le menu"}
                    </button>
                  </div>
                </section>

                {/* Indicateurs */}
                <div className="mb-6 grid grid-cols-2 gap-4">
                  <div className="border border-neutral-200 bg-white p-5">
                    <p className="text-xs text-neutral-500">Catégories</p>
                    <p className="mt-2 text-3xl font-semibold">
                      {menu.categories.length}
                    </p>
                  </div>
                  <div className="border border-neutral-200 bg-white p-5">
                    <p className="text-xs text-neutral-500">Articles</p>
                    <p className="mt-2 text-3xl font-semibold">
                      {menu.items.length}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="mb-6 flex flex-wrap gap-3">
                  <button
                    onClick={() => {
                      setShowCategoryForm((value) => !value);
                      setShowItemForm(false);
                    }}
                    className="border border-neutral-300 bg-white px-4 py-3 text-sm font-medium hover:bg-neutral-50"
                  >
                    {showCategoryForm
                      ? "Fermer le formulaire"
                      : "+ Nouvelle catégorie"}
                  </button>

                  <button
                    onClick={() => {
                      setShowItemForm((value) => !value);
                      setShowCategoryForm(false);
                    }}
                    disabled={menu.categories.length === 0}
                    className="bg-black px-4 py-3 text-sm font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {showItemForm ? "Fermer le formulaire" : "+ Nouvel article"}
                  </button>
                </div>

                {/* Formulaires */}
                {showCategoryForm && (
                  <form
                    onSubmit={handleCreateCategory}
                    className="mb-6 border border-neutral-200 bg-white p-5 sm:p-6"
                  >
                    <h3 className="mb-5 text-base font-semibold">
                      Créer une catégorie
                    </h3>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="category-name"
                          className="mb-2 block text-xs font-medium text-neutral-600"
                        >
                          Nom de la catégorie *
                        </label>
                        <input
                          id="category-name"
                          value={categoryName}
                          onChange={(event) =>
                            setCategoryName(event.target.value)
                          }
                          required
                          maxLength={150}
                          placeholder="Ex. : Entrées"
                          className="w-full border border-neutral-200 px-3 py-3 text-sm outline-none focus:border-neutral-500"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="category-description"
                          className="mb-2 block text-xs font-medium text-neutral-600"
                        >
                          Description
                        </label>
                        <input
                          id="category-description"
                          value={categoryDescription}
                          onChange={(event) =>
                            setCategoryDescription(event.target.value)
                          }
                          placeholder="Ex. : Nos entrées et salades"
                          className="w-full border border-neutral-200 px-3 py-3 text-sm outline-none focus:border-neutral-500"
                        />
                      </div>
                    </div>

                    <div className="mt-5 flex justify-end">
                      <button
                        type="submit"
                        disabled={saving}
                        className="bg-black px-5 py-3 text-sm font-medium text-white disabled:opacity-50"
                      >
                        {saving ? "Enregistrement..." : "Créer la catégorie"}
                      </button>
                    </div>
                  </form>
                )}

                {showItemForm && (
                  <form
                    onSubmit={handleCreateItem}
                    className="mb-6 border border-neutral-200 bg-white p-5 sm:p-6"
                  >
                    <h3 className="mb-5 text-base font-semibold">
                      Ajouter un article
                    </h3>

                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      <div>
                        <label
                          htmlFor="item-name"
                          className="mb-2 block text-xs font-medium text-neutral-600"
                        >
                          Nom de l'article *
                        </label>
                        <input
                          id="item-name"
                          value={itemName}
                          onChange={(event) =>
                            setItemName(event.target.value)
                          }
                          required
                          maxLength={150}
                          placeholder="Ex. : Poulet DG"
                          className="w-full border border-neutral-200 px-3 py-3 text-sm outline-none focus:border-neutral-500"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="item-category"
                          className="mb-2 block text-xs font-medium text-neutral-600"
                        >
                          Catégorie *
                        </label>
                        <select
                          id="item-category"
                          value={itemCategoryId}
                          onChange={(event) =>
                            setItemCategoryId(event.target.value)
                          }
                          required
                          className="w-full border border-neutral-200 bg-white px-3 py-3 text-sm outline-none focus:border-neutral-500"
                        >
                          {menu.categories.map((category) => (
                            <option key={category.id} value={category.id}>
                              {category.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="item-price"
                          className="mb-2 block text-xs font-medium text-neutral-600"
                        >
                          Prix ({menu.currency}) *
                        </label>
                        <input
                          id="item-price"
                          type="number"
                          min="0"
                          step="1"
                          value={itemPrice}
                          onChange={(event) =>
                            setItemPrice(event.target.value)
                          }
                          required
                          placeholder="Ex. : 4500"
                          className="w-full border border-neutral-200 px-3 py-3 text-sm outline-none focus:border-neutral-500"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="item-preparation"
                          className="mb-2 block text-xs font-medium text-neutral-600"
                        >
                          Préparation (minutes)
                        </label>
                        <input
                          id="item-preparation"
                          type="number"
                          min="0"
                          step="1"
                          value={itemPreparationTime}
                          onChange={(event) =>
                            setItemPreparationTime(event.target.value)
                          }
                          placeholder="Ex. : 25"
                          className="w-full border border-neutral-200 px-3 py-3 text-sm outline-none focus:border-neutral-500"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor="item-description"
                          className="mb-2 block text-xs font-medium text-neutral-600"
                        >
                          Description
                        </label>
                        <input
                          id="item-description"
                          value={itemDescription}
                          onChange={(event) =>
                            setItemDescription(event.target.value)
                          }
                          placeholder="Décrivez brièvement cet article..."
                          className="w-full border border-neutral-200 px-3 py-3 text-sm outline-none focus:border-neutral-500"
                        />
                      </div>
                    </div>

                    <div className="mt-5 flex justify-end">
                      <button
                        type="submit"
                        disabled={saving || menu.categories.length === 0}
                        className="bg-black px-5 py-3 text-sm font-medium text-white disabled:opacity-50"
                      >
                        {saving ? "Enregistrement..." : "Ajouter l'article"}
                      </button>
                    </div>
                  </form>
                )}

                {/* Liste des catégories et articles */}
                <section>
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-base font-semibold">
                      Contenu du menu
                    </h3>
                    <button
                      onClick={loadMenu}
                      className="text-xs font-medium text-neutral-500 hover:text-black"
                    >
                      Actualiser
                    </button>
                  </div>

                  {menu.categories.length === 0 ? (
                    <div className="border border-dashed border-neutral-300 bg-white p-10 text-center">
                      <h4 className="font-semibold">
                        Votre menu est encore vide
                      </h4>
                      <p className="mt-2 text-sm text-neutral-500">
                        Commencez par créer une catégorie, puis ajoutez vos
                        premiers articles.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {menu.categories.map((category) => {
                        const categoryItems = menu.items.filter(
                          (item) => item.category_id === category.id,
                        );

                        return (
                          <section
                            key={category.id}
                            className="border border-neutral-200 bg-white"
                          >
                            <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
                              <div>
                                <h4 className="text-sm font-semibold">
                                  {category.name}
                                </h4>
                                {category.description && (
                                  <p className="mt-1 text-xs text-neutral-400">
                                    {category.description}
                                  </p>
                                )}
                              </div>
                              <span className="text-xs text-neutral-400">
                                {categoryItems.length} article(s)
                              </span>
                            </div>

                            {categoryItems.length === 0 ? (
                              <p className="px-5 py-5 text-xs text-neutral-400">
                                Aucun article dans cette catégorie.
                              </p>
                            ) : (
                              <div className="divide-y divide-neutral-100">
                                {categoryItems.map((item) => (
                                  <div
                                    key={item.id}
                                    className="flex items-center justify-between gap-4 px-5 py-4"
                                  >
                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-medium">
                                        {item.name}
                                      </p>
                                      {item.description && (
                                        <p className="mt-1 truncate text-xs text-neutral-400">
                                          {item.description}
                                        </p>
                                      )}
                                      <p className="mt-1 text-[11px] text-neutral-400">
                                        {item.is_available
                                          ? "Disponible"
                                          : "Indisponible"}
                                        {!item.is_active && " · Archivé"}
                                      </p>
                                    </div>

                                    <p className="shrink-0 text-sm font-semibold tabular-nums">
                                      {formatPrice(
                                        Number(item.price),
                                        item.currency,
                                      )}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </section>
                        );
                      })}
                    </div>
                  )}
                </section>
              </>
            ) : (
              <div className="border border-neutral-200 bg-white p-8 text-center">
                <p className="text-sm text-neutral-500">
                  Impossible de charger le menu de cet établissement.
                </p>
                <button
                  onClick={loadMenu}
                  className="mt-4 bg-black px-4 py-2.5 text-sm text-white"
                >
                  Réessayer
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
