import { notFound } from "next/navigation";
import PublicMenuClient from "./public-menu-client";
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

  const restaurant = menu.restaurant;
  const categories = [...menu.categories].sort(
    (a, b) => a.display_order - b.display_order,
  );
  const items = menu.items;

  return (
    <PublicMenuClient
      restaurant={restaurant}
      categories={categories}
      items={items}
    />
  );
}