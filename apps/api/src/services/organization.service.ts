
import { randomUUID } from "node:crypto";
import { pool } from "../config/database.js";

interface OnboardOrganizationInput {
  organizationName: string;
  restaurantName: string;
  currency: "XAF" | "XOF" | "EUR" | "USD";
  timezone: string;
}

function createSlug(value: string): string {
  const base = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

  return `${base || "workspace"}-${randomUUID().slice(0, 8)}`;
}

export async function onboardOrganization(
  input: OnboardOrganizationInput,
  appwriteUserId: string,
) {
  const db = await pool.connect();

  try {
    await db.query("BEGIN");

    const organizationSlug = createSlug(input.organizationName);
    const restaurantSlug = createSlug(input.restaurantName);

    const organizationResult = await db.query(
      `INSERT INTO organizations (name, slug)
       VALUES ($1, $2)
       RETURNING id, name, slug`,
      [input.organizationName.trim(), organizationSlug],
    );

    const organization = organizationResult.rows[0];

    const restaurantResult = await db.query(
      `INSERT INTO restaurants (
         organization_id,
         name,
         slug,
         default_currency,
         timezone,
         status
       )
       VALUES ($1, $2, $3, $4, $5, 'active')
       RETURNING id, name, slug, default_currency, timezone, status`,
      [
        organization.id,
        input.restaurantName.trim(),
        restaurantSlug,
        input.currency,
        input.timezone,
      ],
    );

    const restaurant = restaurantResult.rows[0];

    await db.query(
      `INSERT INTO memberships (
         organization_id,
         appwrite_user_id,
         role
       )
       VALUES ($1, $2, 'owner')`,
      [organization.id, appwriteUserId],
    );

    await db.query("COMMIT");

    return {
      organization,
      restaurant,
      role: "owner",
    };
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}


export async function getUserOrganizations(appwriteUserId: string) {
  const result = await pool.query(
    `
    SELECT
      o.id AS organization_id,
      o.name AS organization_name,
      o.slug AS organization_slug,
      m.role,
      r.id AS restaurant_id,
      r.name AS restaurant_name,
      r.slug AS restaurant_slug,
      r.default_currency,
      r.timezone,
      r.status AS restaurant_status
    FROM memberships m
    INNER JOIN organizations o
      ON o.id = m.organization_id
    LEFT JOIN restaurants r
      ON r.organization_id = o.id
    WHERE m.appwrite_user_id = $1
    ORDER BY o.created_at ASC, r.created_at ASC
    `,
    [appwriteUserId],
  );

  const organizations = new Map();

  for (const row of result.rows) {
    if (!organizations.has(row.organization_id)) {
      organizations.set(row.organization_id, {
        id: row.organization_id,
        name: row.organization_name,
        slug: row.organization_slug,
        role: row.role,
        restaurants: [],
      });
    }

    if (row.restaurant_id) {
      organizations.get(row.organization_id).restaurants.push({
        id: row.restaurant_id,
        name: row.restaurant_name,
        slug: row.restaurant_slug,
        currency: row.default_currency,
        timezone: row.timezone,
        status: row.restaurant_status,
      });
    }
  }

  return Array.from(organizations.values());
}
