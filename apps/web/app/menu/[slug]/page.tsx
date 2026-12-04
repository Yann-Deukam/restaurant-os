
import { notFound } from "next/navigation";
export const instant = false;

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
}

interface PublicMenuResponse {
  success: boolean;
  data: {
    restaurant: Restaurant;
    categories: MenuCategory[];
    items: MenuItem[];
  };
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

function formatPrice(price: number | string, currency: string) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(price));
}

async function getPublicMenu(slug: string) {
  if (!API_URL) {
    throw new Error("L'URL de l'API n'est pas configurée.");
  }

  const response = await fetch(
    `${API_URL}/api/v1/menus/public/${encodeURIComponent(slug)}`,
    {
      cache: "no-store",
    },
  );

  if (response.status === 404) {
    notFound();
  }

  if (!response.ok) {
    throw new Error("Impossible de charger le menu.");
  }

  const result = (await response.json()) as PublicMenuResponse;

  return result.data;
}

export default async function PublicMenuPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const menu = await getPublicMenu(slug);

  const categories = [...menu.categories].sort(
    (a, b) => a.display_order - b.display_order,
  );

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#22221F]">
      {/* Restaurant header */}
      <header className="border-b border-[#E9E6DF] bg-white">
        <div className="mx-auto max-w-5xl px-5 py-12 text-center sm:py-16">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-[#8A8175]">
            Notre carte
          </p>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            {menu.restaurant.name}
          </h1>

          <p className="mt-4 text-sm text-[#77736B]">
            Découvrez notre sélection et nos spécialités.
          </p>
        </div>
      </header>

      {/* Category navigation */}
      {categories.length > 0 && (
        <nav className="sticky top-0 z-20 border-b border-[#E9E6DF] bg-[#FAF9F6]/95 backdrop-blur">
          <div className="mx-auto flex max-w-5xl gap-6 overflow-x-auto px-5 py-4">
            {categories.map((category) => (
              <a
                key={category.id}
                href={`#category-${category.id}`}
                className="shrink-0 text-sm font-medium text-[#69655E] transition hover:text-black"
              >
                {category.name}
              </a>
            ))}
          </div>
        </nav>
      )}

      {/* Menu content */}
      <div className="mx-auto max-w-5xl px-5 py-12 sm:py-16">
        {categories.length === 0 ? (
          <div className="py-20 text-center">
            <h2 className="text-xl font-semibold">
              Menu en préparation
            </h2>
            <p className="mt-2 text-sm text-[#77736B]">
              Notre carte sera bientôt disponible.
            </p>
          </div>
        ) : (
          <div className="space-y-16">
            {categories.map((category) => {
              const categoryItems = menu.items
                .filter((item) => item.category_id === category.id)
                .sort((a, b) => a.display_order - b.display_order);

              return (
                <section
                  key={category.id}
                  id={`category-${category.id}`}
                  className="scroll-mt-24"
                >
                  <div className="mb-7 border-b border-[#DCD8D0] pb-4">
                    <h2 className="text-2xl font-semibold tracking-tight">
                      {category.name}
                    </h2>

                    {category.description && (
                      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#77736B]">
                        {category.description}
                      </p>
                    )}
                  </div>

                  {categoryItems.length === 0 ? (
                    <p className="text-sm text-[#88847C]">
                      Aucun plat dans cette catégorie pour le moment.
                    </p>
                  ) : (
                    <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
                      {categoryItems.map((item) => (
                        <article
                          key={item.id}
                          className={`flex gap-4 ${
                            !item.is_available ? "opacity-55" : ""
                          }`}
                        >
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={item.name}
                              className="h-24 w-24 shrink-0 rounded-sm object-cover sm:h-28 sm:w-28"
                            />
                          ) : (
                            <div className="flex h-24 w-24 shrink-0 items-center justify-center bg-[#EEEAE2] text-xs text-[#999187] sm:h-28 sm:w-28">
                              Photo
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-3">
                              <h3 className="font-semibold leading-6">
                                {item.name}
                              </h3>

                              <span className="shrink-0 text-sm font-semibold">
                                {formatPrice(
                                  item.price,
                                  item.currency || menu.restaurant.default_currency,
                                )}
                              </span>
                            </div>

                            {item.description && (
                              <p className="mt-2 text-sm leading-6 text-[#77736B]">
                                {item.description}
                              </p>
                            )}

                            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#89847B]">
                              {item.preparation_time_minutes && (
                                <span>
                                  {item.preparation_time_minutes} min
                                </span>
                              )}

                              {!item.is_available && (
                                <span className="font-medium text-[#A34D3D]">
                                  Indisponible
                                </span>
                              )}
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>

      <footer className="border-t border-[#E9E6DF] bg-white px-5 py-8 text-center">
        <p className="text-sm font-medium">{menu.restaurant.name}</p>
        <p className="mt-2 text-xs text-[#999187]">
          Menu numérique
        </p>
      </footer>
    </main>
  );
}
