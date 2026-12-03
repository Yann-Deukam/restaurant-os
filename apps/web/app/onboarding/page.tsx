
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api/client";

interface OnboardingResponse {
  success: boolean;
  message: string;
  data: {
    organization: {
      id: string;
      name: string;
      slug: string;
    };
    restaurant: {
      id: string;
      name: string;
      slug: string;
      default_currency: string;
      timezone: string;
      status: string;
    };
    role: string;
  };
}

const steps = [
  { number: 1, label: "Organisation" },
  { number: 2, label: "Restaurant" },
  { number: 3, label: "Confirmation" },
];

export default function OnboardingPage() {
  const router = useRouter();

  const [step, setStep] = useState(1);

  const [organizationName, setOrganizationName] = useState("");
  const [restaurantName, setRestaurantName] = useState("");
  const [currency, setCurrency] = useState("XAF");
  const [timezone, setTimezone] = useState("Africa/Douala");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<OnboardingResponse["data"] | null>(
    null,
  );

  const inputClass =
    "h-12 w-full border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900";

  const labelClass =
    "mb-2 block text-sm font-medium text-neutral-800";

  function nextStep() {
    setError("");

    if (step === 1 && organizationName.trim().length < 2) {
      setError("Le nom de l'organisation doit contenir au moins 2 caractères.");
      return;
    }

    if (step === 2 && restaurantName.trim().length < 2) {
      setError("Le nom du restaurant doit contenir au moins 2 caractères.");
      return;
    }

    setStep((current) => Math.min(current + 1, 3));
  }

  function previousStep() {
    setError("");
    setStep((current) => Math.max(current - 1, 1));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (step !== 3 || loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await apiRequest<OnboardingResponse>(
        "/organizations/onboard",
        {
          method: "POST",
          body: JSON.stringify({
            organizationName: organizationName.trim(),
            restaurantName: restaurantName.trim(),
            currency,
            timezone,
          }),
        },
      );

      setResult(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue pendant la création.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="h-dvh w-full overflow-hidden bg-white text-neutral-900">
      <div className="grid h-full grid-cols-1 lg:grid-cols-[320px_1fr]">

        {/* LEFT PANEL */}
        <aside className="hidden h-full flex-col justify-between border-r border-neutral-200 bg-[#F7F7F7] p-8 lg:flex xl:p-12">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center bg-neutral-900 text-sm font-semibold text-white">
                R
              </div>
              <span className="font-semibold tracking-tight">
                Restaurant OS
              </span>
            </div>

            <div className="mt-24">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">
                Configuration initiale
              </p>

              <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight">
                Construisons votre espace de travail.
              </h1>

              <p className="mt-4 max-w-xs text-sm leading-6 text-neutral-500">
                Quelques informations suffisent pour préparer votre
                environnement de gestion.
              </p>
            </div>

            <div className="mt-16 space-y-7">
              {steps.map((item) => {
                const active = step === item.number;
                const completed = step > item.number;

                return (
                  <div key={item.number} className="flex items-center gap-4">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center border text-xs font-medium ${
                        active || completed
                          ? "border-neutral-900 bg-neutral-900 text-white"
                          : "border-neutral-300 text-neutral-400"
                      }`}
                    >
                      {completed ? "✓" : item.number}
                    </div>

                    <span
                      className={`text-sm ${
                        active
                          ? "font-semibold text-neutral-900"
                          : "text-neutral-400"
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-neutral-400">
            Restaurant OS · Workspace setup
          </p>
        </aside>

        {/* MAIN PANEL */}
        <section className="flex h-full min-h-0 flex-col">

          {/* HEADER */}
          <header className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-5 py-4 sm:px-8 lg:border-0 lg:px-12 lg:pt-9">
            <div className="flex items-center gap-2 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center bg-neutral-900 text-xs font-semibold text-white">
                R
              </div>
              <span className="text-sm font-semibold">Restaurant OS</span>
            </div>

            <p className="hidden text-xs text-neutral-400 lg:block">
              Création de votre espace
            </p>

            <p className="text-xs font-medium text-neutral-500">
              Étape {step} sur 3
            </p>
          </header>

          {/* MOBILE PROGRESS */}
          <div className="flex shrink-0 gap-1.5 px-5 pt-4 lg:hidden">
            {steps.map((item) => (
              <div
                key={item.number}
                className={`h-1 flex-1 ${
                  item.number <= step
                    ? "bg-neutral-900"
                    : "bg-neutral-200"
                }`}
              />
            ))}
          </div>

          {/* FORM CONTENT */}
          <div className="flex min-h-0 flex-1 flex-col justify-center px-5 py-5 sm:px-10 lg:px-16 xl:px-24">
            {result ? (
              <div className="mx-auto w-full max-w-xl">
                <div className="mb-7 flex h-12 w-12 items-center justify-center bg-neutral-900 text-xl text-white">
                  ✓
                </div>

                <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
                  Configuration terminée
                </p>

                <h2 className="mt-3 text-3xl font-semibold tracking-tight">
                  Votre espace est prêt.
                </h2>

                <p className="mt-3 text-sm leading-6 text-neutral-500">
                  Votre organisation et votre premier restaurant ont
                  été créés avec succès.
                </p>

                <div className="mt-8 divide-y divide-neutral-200 border-y border-neutral-200">
                  <div className="py-4">
                    <p className="text-xs text-neutral-400">Organisation</p>
                    <p className="mt-1 font-medium">
                      {result.organization.name}
                    </p>
                  </div>

                  <div className="py-4">
                    <p className="text-xs text-neutral-400">Restaurant</p>
                    <p className="mt-1 font-medium">
                      {result.restaurant.name}
                    </p>
                  </div>

                  <div className="py-4">
                    <p className="text-xs text-neutral-400">Votre rôle</p>
                    <p className="mt-1 font-medium capitalize">
                      {result.role}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => router.push("/dashboard")}
                  className="mt-8 h-12 w-full bg-neutral-900 text-sm font-medium text-white transition hover:bg-neutral-700"
                >
                  Accéder au tableau de bord
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="mx-auto flex w-full max-w-2xl flex-col"
              >
                {step === 1 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
                      Étape 01 · Organisation
                    </p>

                    <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                      Parlez-nous de votre entreprise.
                    </h2>

                    <p className="mt-4 max-w-lg text-sm leading-6 text-neutral-500">
                      Une organisation peut gérer plusieurs restaurants.
                      Commencez par lui donner un nom.
                    </p>

                    <div className="mt-10 max-w-xl">
                      <label htmlFor="organizationName" className={labelClass}>
                        Nom de l'organisation
                      </label>

                      <input
                        id="organizationName"
                        autoFocus
                        required
                        minLength={2}
                        maxLength={150}
                        value={organizationName}
                        onChange={(event) =>
                          setOrganizationName(event.target.value)
                        }
                        placeholder="Ex. Groupe Deukam"
                        className={inputClass}
                      />

                      <p className="mt-2 text-xs text-neutral-400">
                        Vous pourrez gérer plusieurs établissements
                        depuis cette organisation.
                      </p>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
                      Étape 02 · Restaurant
                    </p>

                    <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                      Configurons votre restaurant.
                    </h2>

                    <p className="mt-4 text-sm leading-6 text-neutral-500">
                      Définissez les informations de base de votre
                      premier établissement.
                    </p>

                    <div className="mt-9 grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label htmlFor="restaurantName" className={labelClass}>
                          Nom du restaurant
                        </label>

                        <input
                          id="restaurantName"
                          autoFocus
                          required
                          minLength={2}
                          maxLength={150}
                          value={restaurantName}
                          onChange={(event) =>
                            setRestaurantName(event.target.value)
                          }
                          placeholder="Ex. Le Jardin"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="currency" className={labelClass}>
                          Devise principale
                        </label>

                        <select
                          id="currency"
                          value={currency}
                          onChange={(event) =>
                            setCurrency(event.target.value)
                          }
                          className={inputClass}
                        >
                          <option value="XAF">XAF — Franc CFA</option>
                          <option value="XOF">XOF — Franc CFA</option>
                          <option value="EUR">EUR — Euro</option>
                          <option value="USD">USD — Dollar</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="timezone" className={labelClass}>
                          Fuseau horaire
                        </label>

                        <select
                          id="timezone"
                          value={timezone}
                          onChange={(event) =>
                            setTimezone(event.target.value)
                          }
                          className={inputClass}
                        >
                          <option value="Africa/Douala">Douala</option>
                          <option value="Africa/Abidjan">Abidjan</option>
                          <option value="Europe/Paris">Paris</option>
                          <option value="Europe/London">Londres</option>
                          <option value="America/New_York">New York</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
                      Étape 03 · Vérification
                    </p>

                    <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                      Tout est prêt ?
                    </h2>

                    <p className="mt-4 text-sm leading-6 text-neutral-500">
                      Vérifiez les informations avant de créer votre espace.
                    </p>

                    <div className="mt-9 divide-y divide-neutral-200 border-y border-neutral-200">
                      <div className="flex items-center justify-between gap-4 py-5">
                        <div>
                          <p className="text-xs text-neutral-400">
                            Organisation
                          </p>
                          <p className="mt-1 text-sm font-medium">
                            {organizationName}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="text-xs font-medium underline underline-offset-4"
                        >
                          Modifier
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-4 py-5">
                        <div>
                          <p className="text-xs text-neutral-400">
                            Restaurant
                          </p>
                          <p className="mt-1 text-sm font-medium">
                            {restaurantName}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="text-xs font-medium underline underline-offset-4"
                        >
                          Modifier
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-4 py-5">
                        <div>
                          <p className="text-xs text-neutral-400">Devise</p>
                          <p className="mt-1 text-sm font-medium">{currency}</p>
                        </div>

                        <div>
                          <p className="text-xs text-neutral-400">
                            Fuseau horaire
                          </p>
                          <p className="mt-1 text-sm font-medium">
                            {timezone}
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="mt-5 text-xs leading-5 text-neutral-400">
                      Votre organisation, votre restaurant et votre rôle
                      de propriétaire seront créés ensemble.
                    </p>
                  </div>
                )}

                {error && (
                  <p
                    role="alert"
                    className="mt-6 border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                  >
                    {error}
                  </p>
                )}

                {/* NAVIGATION */}
                <div className="mt-10 flex items-center justify-between gap-4 border-t border-neutral-200 pt-5">
                  {step > 1 ? (
                    <button
                      type="button"
                      onClick={previousStep}
                      disabled={loading}
                      className="h-12 px-5 text-sm font-medium text-neutral-600 transition hover:text-neutral-900 disabled:opacity-40"
                    >
                      Retour
                    </button>
                  ) : (
                    <span className="text-xs text-neutral-400">
                      Configuration initiale
                    </span>
                  )}

                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={nextStep}
                      className="h-12 min-w-36 bg-neutral-900 px-7 text-sm font-medium text-white transition hover:bg-neutral-700"
                    >
                      Continuer →
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={loading}
                      className="h-12 min-w-44 bg-neutral-900 px-7 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loading ? "Création..." : "Créer mon espace"}
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* FOOTER */}
          <footer className="hidden shrink-0 justify-between border-t border-neutral-100 px-8 py-4 text-xs text-neutral-400 sm:flex lg:px-12">
            <span>Restaurant OS</span>
            <span>Configuration sécurisée</span>
          </footer>
        </section>
      </div>
    </main>
  );
}
