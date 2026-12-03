
"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api/client";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";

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

type CreateRestaurantResponse = {
  success: boolean;
  message: string;
  data: Restaurant;
};

export default function RestaurantsPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("XAF");
  const [timezone, setTimezone] = useState("Africa/Douala");

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(null);


    function openCreateForm() {
  setEditingRestaurant(null);
  setName("");
  setCurrency("XAF");
  setTimezone("Africa/Douala");
  setShowForm(true);
}

function openEditForm(restaurant: Restaurant) {
  setEditingRestaurant(restaurant);
  setName(restaurant.name);
  setCurrency(restaurant.currency);
  setTimezone(restaurant.timezone);
  setShowForm(true);
}


  async function loadOrganizations() {
    try {
      setLoading(true);
      setError("");

      const response =
        await apiRequest<OrganizationsResponse>("/organizations/me");

      setOrganizations(response.data);

      if (response.data.length > 0 && !organizationId) {
        setOrganizationId(response.data[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de charger les restaurants.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrganizations();
    // Chargement initial des organisations.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedOrganization = organizations.find(
    (organization) => organization.id === organizationId,
  );


async function handleCreateRestaurant(
  event: React.FormEvent<HTMLFormElement>,
) {
  event.preventDefault();

  if (!organizationId) {
    setError("Aucune organisation sélectionnée.");
    return;
  }

  try {
    setCreating(true);
    setError("");
    setSuccess("");

    const payload = {
      name,
      currency,
      timezone,
    };

    if (editingRestaurant) {
      // Mode modification
      await apiRequest(`/restaurants/${editingRestaurant.id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      setSuccess("Le restaurant a été modifié avec succès.");
    } else {
      // Mode création
      await apiRequest<CreateRestaurantResponse>("/restaurants", {
        method: "POST",
        body: JSON.stringify({
          organizationId,
          ...payload,
        }),
      });

      setSuccess("Le restaurant a été créé avec succès.");
    }

    setName("");
    setShowForm(false);
    setEditingRestaurant(null);

    await loadOrganizations();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : editingRestaurant
          ? "Impossible de modifier le restaurant."
          : "Impossible de créer le restaurant.",
    );
  } finally {
    setCreating(false);
  }
}




  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-[#F6F6F5] text-neutral-900 lg:flex-row">
      <DashboardSidebar
        organizationName={selectedOrganization?.name}
        organizationRole={selectedOrganization?.role}
      />

      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex min-h-19 shrink-0 items-center justify-between border-b border-neutral-200 bg-white px-5 sm:px-8">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-neutral-400">
              Gestion de l'espace
            </p>
            <h1 className="mt-1 truncate text-xl font-semibold tracking-tight">
              Restaurants
            </h1>
          </div>
          
            <button
            type="button"
            onClick={() => {
                if (showForm) {
                setShowForm(false);
                setEditingRestaurant(null);
                } else {
                openCreateForm();
                }

                setError("");
                setSuccess("");
            }}
            className="inline-flex shrink-0 items-center gap-2 bg-neutral-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-neutral-800"
            >
            <span className="text-base leading-none">
                {showForm ? "−" : "+"}
            </span>

            <span className="hidden sm:inline">
                {showForm
                ? "Fermer le formulaire"
                : "Créer un restaurant"}
            </span>

            <span className="sm:hidden">
                {showForm ? "Fermer" : "Créer"}
            </span>
            </button>

        </header>

      {/* Content */}
      <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8">
        <div className="mx-auto w-full max-w-310">
          <div className="mb-7">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-neutral-400">
                  Votre organisation
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950">
                  Vos établissements
                </h2>
                <p className="mt-1.5 text-sm text-neutral-500">
                  Gérez les restaurants rattachés à votre organisation.
                </p>
              </div>
              <div className="hidden border-l border-neutral-200 pl-6 text-right sm:block">
                <p className="text-2xl font-semibold tabular-nums">
                  {selectedOrganization?.restaurants.length ?? 0}
                </p>
                <p className="mt-1 text-[11px] text-neutral-400">Établissement(s)</p>
              </div>
            </div>
          </div>

          {/* Organization selector */}
          {organizations.length > 1 && (
            <div className="mb-6 max-w-sm">
              <label className="mb-2 block text-xs font-medium text-neutral-600">
                Organisation
              </label>
              <select
                value={organizationId}
                onChange={(event) => setOrganizationId(event.target.value)}
                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-3 text-sm outline-none focus:border-neutral-500"
              >
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Feedback */}
          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {success}
            </div>
          )}

          {/* Create form */}
          {showForm && (
            <form
              onSubmit={handleCreateRestaurant}
              className="mb-7 rounded-xl border border-neutral-200 bg-white p-5 sm:p-6"
            >
              <div className="mb-6">
                
            <div className="mb-6">
            <h3 className="font-semibold">
                {editingRestaurant
                ? "Modifier le restaurant"
                : "Nouveau restaurant"}
            </h3>

            <p className="mt-1 text-xs text-neutral-500">
                {editingRestaurant
                ? "Modifiez les informations de cet établissement."
                : "Renseignez les informations de votre nouvel établissement."}
            </p>
            </div>

              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-medium">
                    Nom du restaurant
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={150}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Ex : Le Jardin"
                    className="w-full rounded-lg border border-neutral-200 px-3 py-3 text-sm outline-none focus:border-neutral-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium">
                    Devise
                  </label>
                  <select
                    value={currency}
                    onChange={(event) => setCurrency(event.target.value)}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-3 text-sm outline-none focus:border-neutral-500"
                  >
                    <option value="XAF">XAF — Franc CFA (Afrique centrale)</option>
                    <option value="XOF">XOF — Franc CFA (Afrique de l'Ouest)</option>
                    <option value="EUR">EUR — Euro</option>
                    <option value="USD">USD — Dollar américain</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium">
                    Fuseau horaire
                  </label>
                  <select
                    value={timezone}
                    onChange={(event) => setTimezone(event.target.value)}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-3 text-sm outline-none focus:border-neutral-500"
                  >
                    <option value="Africa/Douala">Douala — Africa/Douala</option>
                    <option value="Africa/Abidjan">Abidjan — Africa/Abidjan</option>
                    <option value="Europe/Paris">Paris — Europe/Paris</option>
                    <option value="Europe/London">Londres — Europe/London</option>
                    <option value="America/New_York">New York — America/New_York</option>
                  </select>
                </div>
              </div>

              <div className="mt-7 flex justify-end">
                <button
                  type="submit"
                  disabled={creating || !organizationId}
                  className="rounded-lg bg-black px-5 py-3 text-xs font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creating
                    ? "Enregistrement en cours..."
                    : editingRestaurant
                        ? "Enregistrer les modifications"
                        : "Créer le restaurant"}
                </button>
              </div>
            </form>
          )}

          {/* Restaurant list */}
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold">
              Restaurants de l'organisation
            </h3>
            <span className="text-xs text-neutral-400">
              {selectedOrganization?.restaurants.length ?? 0} restaurant(s)
            </span>
          </div>

          {loading ? (
            <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-500">
              Chargement des restaurants...
            </div>
          ) : !selectedOrganization?.restaurants.length ? (
            <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center">
              <div className="text-2xl">⌂</div>
              <h3 className="mt-3 text-sm font-semibold">
                Aucun restaurant pour le moment
              </h3>
              <p className="mt-2 text-xs text-neutral-500">
                Créez votre premier restaurant pour commencer.
              </p>
              <button
                type="button"
                onClick={openCreateForm}
                className="mt-5 rounded-lg bg-black px-4 py-2.5 text-xs font-medium text-white"
                >
                Créer un restaurant
                </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              {selectedOrganization.restaurants.map((restaurant) => (
                <article
                  key={restaurant.id}
                  className="border border-neutral-200 bg-white p-5 transition-colors hover:border-neutral-300 sm:p-6"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-neutral-950 text-lg text-white">
                        ⌂
                      </div>
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-semibold">
                          {restaurant.name}
                        </h4>
                        <p className="mt-1 truncate text-xs text-neutral-400">
                          {restaurant.slug}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-600">
                      {restaurant.status}
                    </span>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-5 border-t border-neutral-100 pt-5">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">Devise</p>
                      <p className="mt-1.5 text-sm font-semibold text-neutral-800">
                        {restaurant.currency}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">
                        Fuseau horaire
                      </p>
                      <p className="mt-1.5 truncate text-sm font-semibold text-neutral-800">
                        {restaurant.timezone}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditForm(restaurant)}
                    className="border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                    >
                    Modifier les informations
                    </button>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
      </section>
    </main>
  );
}
