
"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import MenuQRCode from "@/components/menu/MenuQRCode";
import { apiRequest } from "@/lib/api/client";
import { getAppwriteJWT } from "@/lib/appwrite/auth.service";
import ModifierManager from "./modifier-manager";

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

type MenuImageUploadResponse = {
  success: boolean;
  message?: string;
  data: {
    id: string;
    imageUrl: string;
  };
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

async function uploadMenuImage(
  restaurantId: string,
  targetType: "item" | "category",
  targetId: string,
  file: File,
): Promise<MenuImageUploadResponse> {
  const jwt = await getAppwriteJWT();
  const formData = new FormData();

  formData.append("image", file);
  formData.append("targetType", targetType);
  formData.append("targetId", targetId);

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/v1/menus/restaurants/${restaurantId}/images`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
      body: formData,
    },
  );

  const result =
    (await response.json()) as MenuImageUploadResponse;

  if (!response.ok) {
    throw new Error(
      result.message || "Impossible d'envoyer l'image.",
    );
  }

  return result;
}

function validateImage(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Format non accepté. Utilisez JPEG, PNG ou WebP.";
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return "L'image ne doit pas dépasser 5 Mo.";
  }

  return null;
}

export default function MenuClient() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [restaurantId, setRestaurantId] = useState("");

  const [menu, setMenu] = useState<RestaurantMenu | null>(null);

  const [loadingWorkspace, setLoadingWorkspace] = useState(true);
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showItemForm, setShowItemForm] = useState(false);

  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    null,
  );
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  const [categoryName, setCategoryName] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");

  const [itemName, setItemName] = useState("");
  const [itemDescription, setItemDescription] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [itemCategoryId, setItemCategoryId] = useState("");
  const [itemPreparationTime, setItemPreparationTime] = useState("");

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");

  const selectedOrganization = organizations.find(
    (organization) => organization.id === organizationId,
  );

  const selectedRestaurant = selectedOrganization?.restaurants.find(
    (restaurant) => restaurant.id === restaurantId,
  );

  const activeCategories =
    menu?.categories.filter((category) => category.is_active) ?? [];

  const activeItems =
    menu?.items.filter((item) => item.is_active) ?? [];

  const editingCategory = menu?.categories.find(
    (category) => category.id === editingCategoryId,
  );

  const editingItem = menu?.items.find(
    (item) => item.id === editingItemId,
  );

  const currentImageUrl = editingCategoryId
    ? editingCategory?.image_url
    : editingItemId
      ? editingItem?.image_url
      : null;

  const displayedImage = imagePreview || currentImageUrl || "";

  function closeForms() {
    setShowCategoryForm(false);
    setShowItemForm(false);
    setEditingCategoryId(null);
    setEditingItemId(null);
    clearSelectedImage();
  }

  function clearSelectedImage() {
  if (imagePreview) {
    URL.revokeObjectURL(imagePreview);
  }

  setSelectedImage(null);
  setImagePreview("");
}

  // Génère une URL temporaire pour afficher la photo sélectionnée.
//   useEffect(() => {
//     if (!selectedImage) {
//       setImagePreview("");
//       return;
//     }

//     const objectUrl = URL.createObjectURL(selectedImage);
//     setImagePreview(objectUrl);

//     return () => {
//       URL.revokeObjectURL(objectUrl);
//     };
//   }, [selectedImage]);

  // 1. Charger les organisations et les restaurants.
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

  // 2. Charger le menu du restaurant sélectionné.
  const loadMenu = useCallback(async () => {
    if (!restaurantId) {
      setMenu(null);
      return;
    }

    try {
      setLoadingMenu(true);
      setError("");

      const response = await apiRequest<ApiResponse<RestaurantMenu>>(
        `/menus/restaurants/${restaurantId}`,
      );

      setMenu(response.data);

      const firstActiveCategory = response.data.categories.find(
        (category) => category.is_active,
      );

      if (firstActiveCategory) {
        setItemCategoryId((current) => current || firstActiveCategory.id);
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

  // 3. Sélectionner une nouvelle image.
  function handleImageChange(file: File | undefined) {
  if (!file) return;

  const validationError = validateImage(file);

  if (validationError) {
    setError(validationError);
    return;
  }

  // Libérer l'ancienne URL temporaire.
  if (imagePreview) {
    URL.revokeObjectURL(imagePreview);
  }

  // Créer l'aperçu de la nouvelle image.
  const previewUrl = URL.createObjectURL(file);

  setSelectedImage(file);
  setImagePreview(previewUrl);
  setError("");
}

  // 4. Changer d'organisation.
  function handleOrganizationChange(id: string) {
    const organization = organizations.find((item) => item.id === id);

    setOrganizationId(id);

    const restaurant =
      organization?.restaurants.find((item) => item.status === "active") ??
      organization?.restaurants[0];

    setRestaurantId(restaurant?.id ?? "");
    setMenu(null);
    closeForms();
  }

  // 5. Préparer la modification d'une catégorie.
  function handleEditCategory(category: MenuCategory) {
    clearSelectedImage();
    setEditingCategoryId(category.id);
    setEditingItemId(null);

    setCategoryName(category.name);
    setCategoryDescription(category.description ?? "");

    setShowCategoryForm(true);
    setShowItemForm(false);

    setError("");
    setSuccess("");
  }

  // 6. Créer ou modifier une catégorie.
  async function handleSaveCategory(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!restaurantId || !categoryName.trim()) return;

    const isEditing = Boolean(editingCategoryId);

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const path = editingCategoryId
        ? `/menus/restaurants/${restaurantId}/categories/${editingCategoryId}`
        : `/menus/restaurants/${restaurantId}/categories`;

      const savedCategory = await apiRequest<ApiResponse<MenuCategory>>(
        path,
        {
          method: editingCategoryId ? "PATCH" : "POST",
          body: JSON.stringify({
            name: categoryName.trim(),
            description: categoryDescription.trim() || null,
          }),
        },
      );

      // Si la création a réussi, on conserve son ID.
      // En cas d'échec de l'image, une nouvelle tentative modifiera
      // cette catégorie au lieu d'en créer une deuxième.
      if (!editingCategoryId) {
        setEditingCategoryId(savedCategory.data.id);
      }

      if (selectedImage) {
        await uploadMenuImage(
          restaurantId,
          "category",
          savedCategory.data.id,
          selectedImage,
        );
      }

      setCategoryName("");
      setCategoryDescription("");
      closeForms();

      await loadMenu();

      setSuccess(
        isEditing
          ? "Catégorie modifiée avec succès."
          : "Catégorie créée avec succès.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'enregistrer la catégorie.",
      );
    } finally {
      setSaving(false);
    }
  }

  // 7. Archiver une catégorie.
  async function handleArchiveCategory(category: MenuCategory) {
    const confirmed = window.confirm(
      `Archiver la catégorie « ${category.name} » ? Ses articles ne seront plus visibles dans le menu public.`,
    );

    if (!confirmed || !restaurantId) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/menus/restaurants/${restaurantId}/categories/${category.id}/archive`,
        { method: "PATCH" },
      );

      await loadMenu();
      setSuccess("Catégorie archivée avec succès.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'archiver la catégorie.",
      );
    } finally {
      setSaving(false);
    }
  }

  // 8. Préparer la modification d'un plat.
  function handleEditItem(item: MenuItem) {
    clearSelectedImage();
    setEditingItemId(item.id);
    setEditingCategoryId(null);

    setItemName(item.name);
    setItemDescription(item.description ?? "");
    setItemPrice(String(item.price));
    setItemCategoryId(item.category_id);

    setItemPreparationTime(
      item.preparation_time_minutes === null
        ? ""
        : String(item.preparation_time_minutes),
    );

    setShowItemForm(true);
    setShowCategoryForm(false);

    setError("");
    setSuccess("");
  }

  // 9. Créer ou modifier un plat.
  async function handleSaveItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const price = Number(itemPrice);

    const preparationTime = itemPreparationTime
      ? Number(itemPreparationTime)
      : undefined;

    if (
      !restaurantId ||
      !itemCategoryId ||
      !itemName.trim() ||
      itemPrice.trim() === "" ||
      !Number.isSafeInteger(price) ||
      price < 0
    ) {
      setError("Vérifiez le nom, la catégorie et le prix de l'article.");
      return;
    }

    if (
      preparationTime !== undefined &&
      (!Number.isInteger(preparationTime) ||
        preparationTime < 0 ||
        preparationTime > 1440)
    ) {
      setError(
        "Le temps de préparation doit être un nombre entier entre 0 et 1440.",
      );
      return;
    }

    const isEditing = Boolean(editingItemId);

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const path = editingItemId
        ? `/menus/restaurants/${restaurantId}/items/${editingItemId}`
        : `/menus/restaurants/${restaurantId}/items`;

      const savedItem = await apiRequest<ApiResponse<MenuItem>>(path, {
        method: editingItemId ? "PATCH" : "POST",
        body: JSON.stringify({
          categoryId: itemCategoryId,
          name: itemName.trim(),
          description: itemDescription.trim() || null,
          price,
          preparationTimeMinutes:
            preparationTime === undefined
              ? null
              : preparationTime,
        }),
      });

      // Même principe que pour les catégories :
      // on conserve l'ID pour éviter les doublons en cas d'échec photo.
      if (!editingItemId) {
        setEditingItemId(savedItem.data.id);
      }

      if (selectedImage) {
        await uploadMenuImage(
          restaurantId,
          "item",
          savedItem.data.id,
          selectedImage,
        );
      }

      setItemName("");
      setItemDescription("");
      setItemPrice("");
      setItemPreparationTime("");

      closeForms();

      await loadMenu();

      setSuccess(
        isEditing
          ? "Article modifié avec succès."
          : "Article ajouté au menu avec succès.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'enregistrer l'article.",
      );
    } finally {
      setSaving(false);
    }
  }

  // 10. Changer la disponibilité d'un plat.
  async function handleAvailabilityChange(item: MenuItem) {
    if (!restaurantId) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/menus/restaurants/${restaurantId}/items/${item.id}/availability`,
        {
          method: "PATCH",
          body: JSON.stringify({
            isAvailable: !item.is_available,
          }),
        },
      );

      await loadMenu();

      setSuccess(
        item.is_available
          ? `${item.name} est maintenant indisponible.`
          : `${item.name} est maintenant disponible.`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de modifier la disponibilité.",
      );
    } finally {
      setSaving(false);
    }
  }

  // 11. Archiver un plat.
  async function handleArchiveItem(item: MenuItem) {
    const confirmed = window.confirm(
      `Archiver « ${item.name} » ? Il ne sera plus visible dans le menu public.`,
    );

    if (!confirmed || !restaurantId) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/menus/restaurants/${restaurantId}/items/${item.id}/archive`,
        { method: "PATCH" },
      );

      await loadMenu();
      setSuccess("Article archivé avec succès.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'archiver l'article.",
      );
    } finally {
      setSaving(false);
    }
  }

  // 12. Publier ou dépublier le menu.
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
    return (
      new Intl.NumberFormat("fr-FR", {
        maximumFractionDigits: 0,
      }).format(Number(price)) + ` ${currency}`
    );
  }

  // Écran de chargement initial.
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
                        closeForms();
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
                        {activeCategories.length} catégorie(s) ·{" "}
                        {activeItems.length} article(s) actif(s) · {menu.currency}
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
               {menu.is_published && (
                <MenuQRCode
                    restaurantName={menu.restaurant_name}
                    organizationName={selectedOrganization?.name}
                    slug={menu.restaurant_slug}
                />
                )}

                <ModifierManager
                  restaurantId={restaurantId}
                  items={activeItems.map((item) => ({
                    id: item.id,
                    name: item.name,
                  }))}
                  currency={menu.currency}
                />
                <div className="mb-6 grid grid-cols-2 gap-4">
                  <div className="border border-neutral-200 bg-white p-5">
                    <p className="text-xs text-neutral-500">
                      Catégories actives
                    </p>
                    <p className="mt-2 text-3xl font-semibold">
                      {activeCategories.length}
                    </p>
                  </div>

                  <div className="border border-neutral-200 bg-white p-5">
                    <p className="text-xs text-neutral-500">
                      Articles actifs
                    </p>
                    <p className="mt-2 text-3xl font-semibold">
                      {activeItems.length}
                    </p>
                  </div>
                </div>

                <div className="mb-6 flex flex-wrap gap-3">
                  <button
                    onClick={() => {
                      closeForms();
                      setShowCategoryForm(true);
                      setCategoryName("");
                      setCategoryDescription("");
                    }}
                    className="border border-neutral-300 bg-white px-4 py-3 text-sm font-medium hover:bg-neutral-50"
                  >
                    + Nouvelle catégorie
                  </button>

                  <button
                    onClick={() => {
                      closeForms();
                      setShowItemForm(true);
                      setItemName("");
                      setItemDescription("");
                      setItemPrice("");
                      setItemPreparationTime("");
                      setItemCategoryId(activeCategories[0]?.id ?? "");
                    }}
                    disabled={activeCategories.length === 0}
                    className="bg-black px-4 py-3 text-sm font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    + Nouvel article
                  </button>
                </div>

                {/* FORMULAIRE CATÉGORIE */}
                {showCategoryForm && (
                  <form
                    onSubmit={handleSaveCategory}
                    className="mb-6 border border-neutral-200 bg-white p-5 sm:p-6"
                  >
                    <div className="mb-5 flex items-center justify-between">
                      <h3 className="text-base font-semibold">
                        {editingCategoryId
                          ? "Modifier la catégorie"
                          : "Créer une catégorie"}
                      </h3>

                      <button
                        type="button"
                        onClick={closeForms}
                        className="text-xs text-neutral-500 hover:text-black"
                      >
                        Annuler
                      </button>
                    </div>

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
                          maxLength={120}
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

                    {/* PHOTO DE LA CATÉGORIE */}
                    <div className="mt-5">
                      <label
                        htmlFor="category-image"
                        className="mb-2 block text-xs font-medium text-neutral-600"
                      >
                        Photo de la catégorie
                      </label>

                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                        <div className="flex h-28 w-36 shrink-0 items-center justify-center overflow-hidden border border-neutral-200 bg-neutral-50">
                          {displayedImage ? (
                            <img
                              src={displayedImage}
                              alt="Aperçu de la catégorie"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-xs text-neutral-400">
                              Aucune image
                            </span>
                          )}
                        </div>

                        <div className="flex-1">
                          <input
                            id="category-image"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(event) =>
                              handleImageChange(event.target.files?.[0])
                            }
                            className="block w-full text-xs text-neutral-500 file:mr-3 file:border-0 file:bg-neutral-100 file:px-4 file:py-2.5 file:text-xs file:font-medium file:text-neutral-800 hover:file:bg-neutral-200"
                          />

                          <p className="mt-2 text-xs text-neutral-400">
                            JPEG, PNG ou WebP · 5 Mo maximum.
                          </p>

                          {selectedImage && (
                            <button
                              type="button"
                              onClick={clearSelectedImage}
                              className="mt-2 text-xs text-red-600 hover:underline"
                            >
                              Retirer la nouvelle photo
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex justify-end">
                      <button
                        type="submit"
                        disabled={saving}
                        className="bg-black px-5 py-3 text-sm font-medium text-white disabled:opacity-50"
                      >
                        {saving
                          ? "Enregistrement..."
                          : editingCategoryId
                            ? "Enregistrer les modifications"
                            : "Créer la catégorie"}
                      </button>
                    </div>
                  </form>
                )}

                {/* FORMULAIRE ARTICLE */}
                {showItemForm && (
                  <form
                    onSubmit={handleSaveItem}
                    className="mb-6 border border-neutral-200 bg-white p-5 sm:p-6"
                  >
                    <div className="mb-5 flex items-center justify-between">
                      <h3 className="text-base font-semibold">
                        {editingItemId
                          ? "Modifier l'article"
                          : "Ajouter un article"}
                      </h3>

                      <button
                        type="button"
                        onClick={closeForms}
                        className="text-xs text-neutral-500 hover:text-black"
                      >
                        Annuler
                      </button>
                    </div>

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
                          {activeCategories.map((category) => (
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
                          max="1440"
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

                    {/* PHOTO DU PLAT */}
                    <div className="mt-5">
                      <label
                        htmlFor="item-image"
                        className="mb-2 block text-xs font-medium text-neutral-600"
                      >
                        Photo du plat
                      </label>

                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                        <div className="flex h-32 w-40 shrink-0 items-center justify-center overflow-hidden border border-neutral-200 bg-neutral-50">
                          {displayedImage ? (
                            <img
                              src={displayedImage}
                              alt="Aperçu du plat"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-xs text-neutral-400">
                              Aucune image
                            </span>
                          )}
                        </div>

                        <div className="flex-1">
                          <input
                            id="item-image"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(event) =>
                              handleImageChange(event.target.files?.[0])
                            }
                            className="block w-full text-xs text-neutral-500 file:mr-3 file:border-0 file:bg-neutral-100 file:px-4 file:py-2.5 file:text-xs file:font-medium file:text-neutral-800 hover:file:bg-neutral-200"
                          />

                          <p className="mt-2 text-xs text-neutral-400">
                            JPEG, PNG ou WebP · 5 Mo maximum.
                          </p>

                          {selectedImage && (
                            <button
                              type="button"
                              onClick={clearSelectedImage}
                              className="mt-2 text-xs text-red-600 hover:underline"
                            >
                              Retirer la nouvelle photo
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex justify-end">
                      <button
                        type="submit"
                        disabled={saving || activeCategories.length === 0}
                        className="bg-black px-5 py-3 text-sm font-medium text-white disabled:opacity-50"
                      >
                        {saving
                          ? "Enregistrement..."
                          : editingItemId
                            ? "Enregistrer les modifications"
                            : "Ajouter l'article"}
                      </button>
                    </div>
                  </form>
                )}

                {/* CONTENU DU MENU */}
                <section>
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-base font-semibold">
                      Contenu du menu
                    </h3>

                    <button
                      onClick={loadMenu}
                      disabled={saving}
                      className="text-xs font-medium text-neutral-500 hover:text-black disabled:opacity-50"
                    >
                      Actualiser
                    </button>
                  </div>

                  {activeCategories.length === 0 ? (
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
                      {activeCategories.map((category) => {
                        const categoryItems = activeItems.filter(
                          (item) => item.category_id === category.id,
                        );

                        return (
                          <section
                            key={category.id}
                            className="border border-neutral-200 bg-white"
                          >
                            <div className="flex flex-col justify-between gap-3 border-b border-neutral-100 px-5 py-4 sm:flex-row sm:items-center">
                              <div className="flex min-w-0 items-center gap-3">
                                {category.image_url && (
                                  <img
                                    src={category.image_url}
                                    alt=""
                                    className="h-12 w-12 shrink-0 object-cover"
                                  />
                                )}

                                <div>
                                  <h4 className="text-sm font-semibold">
                                    {category.name}
                                  </h4>

                                  {category.description && (
                                    <p className="mt-1 text-xs text-neutral-400">
                                      {category.description}
                                    </p>
                                  )}

                                  <span className="mt-1 block text-xs text-neutral-400">
                                    {categoryItems.length} article(s)
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleEditCategory(category)}
                                  disabled={saving}
                                  className="border border-neutral-200 px-3 py-2 text-xs font-medium hover:bg-neutral-50 disabled:opacity-50"
                                >
                                  Modifier
                                </button>

                                <button
                                  onClick={() =>
                                    handleArchiveCategory(category)
                                  }
                                  disabled={saving}
                                  className="px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                                >
                                  Archiver
                                </button>
                              </div>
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
                                    className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
                                  >
                                    <div className="flex min-w-0 items-center gap-3">
                                      {item.image_url && (
                                        <img
                                          src={item.image_url}
                                          alt=""
                                          className="h-14 w-14 shrink-0 object-cover"
                                        />
                                      )}

                                      <div className="min-w-0">
                                        <p className="text-sm font-medium">
                                          {item.name}
                                        </p>

                                        {item.description && (
                                          <p className="mt-1 text-xs text-neutral-400">
                                            {item.description}
                                          </p>
                                        )}

                                        <p className="mt-1 text-[11px] text-neutral-400">
                                          {item.is_available
                                            ? "Disponible"
                                            : "Indisponible"}
                                          {item.preparation_time_minutes !==
                                            null &&
                                            ` · ${item.preparation_time_minutes} min`}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                      <p className="mr-2 text-sm font-semibold tabular-nums">
                                        {formatPrice(
                                          Number(item.price),
                                          item.currency,
                                        )}
                                      </p>

                                      <button
                                        onClick={() =>
                                          handleAvailabilityChange(item)
                                        }
                                        disabled={saving}
                                        className="border border-neutral-200 px-3 py-2 text-xs font-medium hover:bg-neutral-50 disabled:opacity-50"
                                      >
                                        {item.is_available
                                          ? "Indisponible"
                                          : "Rendre disponible"}
                                      </button>

                                      <button
                                        onClick={() => handleEditItem(item)}
                                        disabled={saving}
                                        className="border border-neutral-200 px-3 py-2 text-xs font-medium hover:bg-neutral-50 disabled:opacity-50"
                                      >
                                        Modifier
                                      </button>

                                      <button
                                        onClick={() => handleArchiveItem(item)}
                                        disabled={saving}
                                        className="px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                                      >
                                        Archiver
                                      </button>
                                    </div>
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
