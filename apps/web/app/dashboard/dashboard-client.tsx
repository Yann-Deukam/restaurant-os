
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

const navigation = [
  { label: "Vue d'ensemble", icon: "◫", href: "/dashboard", active: true },
  { label: "Commandes", icon: "▤", href: "/dashboard/orders" },
  { label: "Menu", icon: "☷", href: "/dashboard/menu" },
  { label: "Réservations", icon: "▦", href: "/dashboard/reservations" },
  { label: "Clients", icon: "♙", href: "/dashboard/customers" },
];

const management = [
  { label: "Équipe", icon: "♧", href: "/dashboard/team" },
  { label: "Établissements", icon: "⌖", href: "/dashboard/locations" },
  { label: "Paramètres", icon: "⚙", href: "/dashboard/settings" },
];

export default function DashboardPage() {
  const router = useRouter();

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [restaurantId, setRestaurantId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let mounted = true;

    async function loadWorkspace() {
      try {
        setLoading(true);
        setError("");

        const response =
          await apiRequest<OrganizationsResponse>("/organizations/me");

        if (!mounted) return;

        setOrganizations(response.data);

        if (response.data.length === 0) {
          router.replace("/onboarding");
          return;
        }

        const firstOrganization = response.data[0];

        setOrganizationId(firstOrganization.id);
        setRestaurantId(
          firstOrganization.restaurants.find(
            (restaurant) => restaurant.status === "active",
          )?.id ?? firstOrganization.restaurants[0]?.id ?? "",
        );
      } catch (err) {
        if (!mounted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Impossible de charger votre espace de travail.",
        );
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadWorkspace();

    return () => {
      mounted = false;
    };
  }, [router, reloadKey]);

  const selectedOrganization = organizations.find(
    (organization) => organization.id === organizationId,
  );

  const selectedRestaurant = selectedOrganization?.restaurants.find(
    (restaurant) => restaurant.id === restaurantId,
  );

  function changeOrganization(id: string) {
    const organization = organizations.find((item) => item.id === id);

    setOrganizationId(id);
    setRestaurantId(
      organization?.restaurants.find(
        (restaurant) => restaurant.status === "active",
      )?.id ?? organization?.restaurants[0]?.id ?? "",
    );
  }

  if (loading) {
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

  if (error) {
    return (
      <main className="flex h-dvh items-center justify-center bg-neutral-50 p-6">
        <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-7">
          <h1 className="text-lg font-semibold text-neutral-900">
            Espace indisponible
          </h1>
          <p className="mt-2 text-sm text-neutral-500">{error}</p>
          <button
            onClick={() => setReloadKey((value) => value + 1)}
            className="mt-6 w-full rounded-lg bg-black px-4 py-3 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Réessayer
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex h-dvh overflow-hidden bg-[#F7F7F6] text-neutral-900">
      {/* Sidebar */}
      <aside className="hidden w-62.5 shrink-0 flex-col border-r border-neutral-200 bg-white lg:flex">
        <div className="flex h-19 items-center gap-3 border-b border-neutral-100 px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-black text-sm font-bold text-white">
            R
          </div>
          <div>
            <p className="text-[15px] font-semibold tracking-tight">
              Restaurant OS
            </p>
            <p className="text-[11px] text-neutral-400">
              Management platform
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-6">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.13em] text-neutral-400">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] transition ${
                  item.active
                    ? "bg-neutral-100 font-semibold text-black"
                    : "text-neutral-500 hover:bg-neutral-50 hover:text-black"
                }`}
              >
                <span className="w-5 text-center text-base">{item.icon}</span>
                {item.label}
              </a>
            ))}
          </nav>

          <p className="mb-3 mt-9 px-3 text-[10px] font-semibold uppercase tracking-[0.13em] text-neutral-400">
            Administration
          </p>

          <nav className="space-y-1">
            {management.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-neutral-500 transition hover:bg-neutral-50 hover:text-black"
              >
                <span className="w-5 text-center text-base">{item.icon}</span>
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="border-t border-neutral-100 p-4">
          <div className="flex items-center gap-3 rounded-lg p-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-sm font-semibold">
              {selectedOrganization?.name?.charAt(0).toUpperCase() ?? "R"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">
                {selectedOrganization?.name}
              </p>
              <p className="text-[11px] capitalize text-neutral-400">
                {selectedOrganization?.role}
              </p>
            </div>
            <span className="text-neutral-400">···</span>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <section className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="flex h-19 shrink-0 items-center justify-between border-b border-neutral-200 bg-white px-5 sm:px-8">
          <div className="min-w-0">
            <p className="text-[11px] text-neutral-400">
              {selectedOrganization?.name ?? "Restaurant OS"}
            </p>
            <h1 className="truncate text-lg font-semibold tracking-tight">
              Vue d'ensemble
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {organizations.length > 1 && (
              <select
                value={organizationId}
                onChange={(event) => changeOrganization(event.target.value)}
                className="max-w-37.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs outline-none sm:max-w-none"
              >
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                  </option>
                ))}
              </select>
            )}

            <button
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-sm hover:bg-neutral-50"
            >
              ♧
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-black" />
            </button>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-xs font-semibold text-white">
              R
            </div>
          </div>
        </header>

        {/* Dashboard content */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8">
          <div className="mx-auto max-w-350">
            <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm text-neutral-500">
                  Voici ce qui se passe dans votre établissement.
                </p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight">
                  Bonjour, bienvenue !
                </h2>
              </div>

              {selectedOrganization &&
                selectedOrganization.restaurants.length > 0 && (
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-neutral-400">
                      Établissement
                    </span>
                    <select
                      value={restaurantId}
                      onChange={(event) =>
                        setRestaurantId(event.target.value)
                      }
                      className="max-w-55 rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-neutral-400"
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
              <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center">
                <h3 className="font-semibold">
                  Aucun établissement disponible
                </h3>
                <p className="mt-2 text-sm text-neutral-500">
                  Ajoutez un établissement pour commencer à utiliser
                  Restaurant OS.
                </p>
              </div>
            ) : (
              <>
                {/* Overview metrics */}
                <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      label: "Commandes aujourd'hui",
                      value: "—",
                      detail: "Données à connecter",
                    },
                    {
                      label: "Chiffre d'affaires",
                      value: "—",
                      detail: "Données à connecter",
                    },
                    {
                      label: "Réservations",
                      value: "—",
                      detail: "Données à connecter",
                    },
                    {
                      label: "Clients",
                      value: "—",
                      detail: "Données à connecter",
                    },
                  ].map((metric) => (
                    <div
                      key={metric.label}
                      className="rounded-xl border border-neutral-200 bg-white p-5"
                    >
                      <p className="text-xs font-medium text-neutral-500">
                        {metric.label}
                      </p>
                      <p className="mt-4 text-3xl font-semibold tracking-tight">
                        {metric.value}
                      </p>
                      <p className="mt-2 text-[11px] text-neutral-400">
                        {metric.detail}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Main panels */}
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.5fr_1fr]">
                  <section className="rounded-xl border border-neutral-200 bg-white">
                    <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
                      <div>
                        <h3 className="text-sm font-semibold">
                          Activité récente
                        </h3>
                        <p className="mt-1 text-xs text-neutral-400">
                          Suivez les opérations de votre restaurant.
                        </p>
                      </div>
                      <span className="text-xs text-neutral-400">
                        Aujourd'hui
                      </span>
                    </div>
                    <div className="flex min-h-52.5 flex-col items-center justify-center p-6 text-center">
                      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-neutral-100 text-lg">
                        ◷
                      </div>
                      <p className="text-sm font-medium">
                        Aucune activité à afficher
                      </p>
                      <p className="mt-1 max-w-xs text-xs text-neutral-400">
                        Les commandes et événements apparaîtront ici dès que
                        votre équipe commencera à utiliser la plateforme.
                      </p>
                    </div>
                  </section>

                  <section className="rounded-xl border border-neutral-200 bg-white">
                    <div className="border-b border-neutral-100 px-5 py-4">
                      <h3 className="text-sm font-semibold">
                        Votre établissement
                      </h3>
                      <p className="mt-1 text-xs text-neutral-400">
                        Informations générales
                      </p>
                    </div>
                    <div className="space-y-4 p-5">
                      <div>
                        <p className="text-[11px] text-neutral-400">Nom</p>
                        <p className="mt-1 text-sm font-medium">
                          {selectedRestaurant.name}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-neutral-400">
                          Devise
                        </p>
                        <p className="mt-1 text-sm font-medium">
                          {selectedRestaurant.currency}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-neutral-400">
                          Fuseau horaire
                        </p>
                        <p className="mt-1 text-sm font-medium">
                          {selectedRestaurant.timezone}
                        </p>
                      </div>
                      <div className="flex items-center justify-between border-t border-neutral-100 pt-4">
                        <span className="text-xs text-neutral-500">
                          Statut
                        </span>
                        <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-medium capitalize">
                          {selectedRestaurant.status}
                        </span>
                      </div>
                    </div>
                  </section>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
