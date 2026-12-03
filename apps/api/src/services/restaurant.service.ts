
import { randomUUID } from "node:crypto";
import { pool } from "../config/database.js";

interface CreateRestaurantInput {
  organizationId: string;
  name: string;
  currency: "XAF" | "XOF" | "EUR" | "USD";
  timezone: string;
}

interface UpdateRestaurantInput {
  name: string;
  currency: "XAF" | "XOF" | "EUR" | "USD";
  timezone: string;
}

function createSlug(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

  return `${base || "restaurant"}-${randomUUID().slice(0, 8)}`;
}

export async function createRestaurant(
  input: CreateRestaurantInput,
  appwriteUserId: string,
) {
  const slug = createSlug(input.name);

  const result = await pool.query(
    `
    WITH new_restaurant AS (
      INSERT INTO restaurants (
        organization_id,
        name,
        slug,
        default_currency,
        timezone,
        status
      )
      SELECT
        m.organization_id,
        $3,
        $4,
        $5,
        $6,
        'active'
      FROM memberships m
      WHERE
        m.organization_id = $1
        AND m.appwrite_user_id = $2
        AND m.role IN ('owner', 'admin')
      RETURNING
        id,
        organization_id,
        name,
        slug,
        default_currency,
        timezone,
        status,
        created_at
    ),
    new_menu AS (
      INSERT INTO restaurant_menus (restaurant_id)
      SELECT id
      FROM new_restaurant
      RETURNING id
    )
    SELECT *
    FROM new_restaurant
    `,
    [
      input.organizationId,
      appwriteUserId,
      input.name.trim(),
      slug,
      input.currency,
      input.timezone,
    ],
  );

  return result.rows[0] ?? null;
}

export async function updateRestaurant(
  restaurantId: string,
  appwriteUserId: string,
  input: UpdateRestaurantInput,
) {
  const result = await pool.query(
    `
    UPDATE restaurants AS r
    SET
      name = $3,
      default_currency = $4,
      timezone = $5,
      updated_at = NOW()
    FROM memberships AS m
    WHERE
      r.id = $1
      AND m.organization_id = r.organization_id
      AND m.appwrite_user_id = $2
      AND m.role IN ('owner', 'admin')
    RETURNING
      r.id,
      r.organization_id,
      r.name,
      r.slug,
      r.default_currency,
      r.timezone,
      r.status,
      r.updated_at
    `,
    [
      restaurantId,
      appwriteUserId,
      input.name.trim(),
      input.currency,
      input.timezone,
    ],
  );

  return result.rows[0] ?? null;
}
