
import { pool } from "../config/database.js";

interface CreateLocationInput {
  name: string;
  code: string;
  address?: string | null | undefined;
  city?: string | null | undefined;
  countryCode?: string | undefined;
  timezone?: string | undefined;
}

interface UpdateLocationInput {
  name?: string | undefined;
  code?: string | undefined;
  address?: string | null | undefined;
  city?: string | null | undefined;
  countryCode?: string | undefined;
  timezone?: string | undefined;
  isActive?: boolean | undefined;
}
/**
 * Vérifie que l'utilisateur est owner ou admin
 * de l'organisation qui possède le restaurant.
 */
async function hasRestaurantAccess(
  restaurantId: string,
  appwriteUserId: string,
) {
  const result = await pool.query(
    `
    SELECT r.id
    FROM restaurants r
    JOIN memberships m
      ON m.organization_id = r.organization_id
    WHERE
      r.id = $1
      AND m.appwrite_user_id = $2
      AND m.role IN ('owner', 'admin')
    `,
    [restaurantId, appwriteUserId],
  );

  return result.rowCount !== 0;
}

/**
 * Récupère toutes les locations d'un restaurant.
 */
export async function getRestaurantLocations(
  restaurantId: string,
  appwriteUserId: string,
) {
  const hasAccess = await hasRestaurantAccess(
    restaurantId,
    appwriteUserId,
  );

  if (!hasAccess) return null;

  const result = await pool.query(
    `
    SELECT
      id,
      restaurant_id,
      organization_id,
      name,
      code,
      address,
      city,
      country_code,
      timezone,
      is_active
    FROM locations
    WHERE restaurant_id = $1
    ORDER BY name ASC
    `,
    [restaurantId],
  );

  return result.rows;
}

/**
 * Crée une location dans un restaurant.
 * L'organisation est récupérée depuis la base de données,
 * jamais depuis les données envoyées par le frontend.
 */
export async function createLocation(
  restaurantId: string,
  appwriteUserId: string,
  input: CreateLocationInput,
) {
  const hasAccess = await hasRestaurantAccess(
    restaurantId,
    appwriteUserId,
  );

  if (!hasAccess) return null;

  const result = await pool.query(
  `
  INSERT INTO locations (
    restaurant_id,
    organization_id,
    name,
    code,
    address,
    city,
    country_code,
    timezone
  )
  SELECT
    r.id,
    r.organization_id,
    $3,
    $4,
    $5,
    $6,
    $7,
    $8
  FROM restaurants r
  JOIN memberships m
    ON m.organization_id = r.organization_id
  WHERE
    r.id = $1
    AND m.appwrite_user_id = $2
    AND m.role IN ('owner', 'admin')
  RETURNING *
  `,
    [
      restaurantId,
      appwriteUserId,
      input.name.trim(),
      input.code.trim(),
      input.address ?? null,
      input.city ?? null,
      input.countryCode ?? "CM",
      input.timezone ?? "Africa/Douala",
    ],
  );

  return result.rows[0] ?? null;
}

/**
 * Modifie une location existante.
 */
export async function updateLocation(
  locationId: string,
  restaurantId: string,
  appwriteUserId: string,
  input: UpdateLocationInput,
) {
  const hasAccess = await hasRestaurantAccess(
    restaurantId,
    appwriteUserId,
  );

  if (!hasAccess) return null;

  const result = await pool.query(
    `
    UPDATE locations
    SET
      name = CASE WHEN $3::boolean THEN $4 ELSE name END,
      code = CASE WHEN $5::boolean THEN $6 ELSE code END,
      address = CASE WHEN $7::boolean THEN $8 ELSE address END,
      city = CASE WHEN $9::boolean THEN $10 ELSE city END,
      country_code = CASE WHEN $11::boolean THEN $12 ELSE country_code END,
      timezone = CASE WHEN $13::boolean THEN $14 ELSE timezone END,
      is_active = CASE WHEN $15::boolean THEN $16 ELSE is_active END
    WHERE
      id = $1
      AND restaurant_id = $2
    RETURNING *
    `,
    [
      locationId,
      restaurantId,
      input.name !== undefined,
      input.name?.trim() ?? null,
      input.code !== undefined,
      input.code?.trim() ?? null,
      input.address !== undefined,
      input.address ?? null,
      input.city !== undefined,
      input.city ?? null,
      input.countryCode !== undefined,
      input.countryCode ?? null,
      input.timezone !== undefined,
      input.timezone ?? null,
      input.isActive !== undefined,
      input.isActive ?? null,
    ],
  );

  return result.rows[0] ?? null;
}

/**
 * Désactive une location sans supprimer ses données.
 */
export async function deactivateLocation(
  locationId: string,
  restaurantId: string,
  appwriteUserId: string,
) {
  const hasAccess = await hasRestaurantAccess(
    restaurantId,
    appwriteUserId,
  );

  if (!hasAccess) return null;

  const result = await pool.query(
    `
    UPDATE locations
    SET is_active = FALSE
    WHERE
      id = $1
      AND restaurant_id = $2
      AND is_active = TRUE
    RETURNING *
    `,
    [locationId, restaurantId],
  );

  return result.rows[0] ?? null;
}
