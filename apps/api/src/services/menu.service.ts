
import { pool } from "../config/database.js";

interface CreateCategoryInput {
  name: string;
  description?: string | undefined;
  imageUrl?: string | undefined;
  displayOrder?: number | undefined;
}

interface CreateMenuItemInput {
  categoryId: string;
  name: string;
  description?: string | undefined;
  imageUrl?: string | undefined;
  price: number;
  preparationTimeMinutes?: number | undefined;
  displayOrder?: number | undefined;
}
async function ensureMenuAccess(
  restaurantId: string,
  appwriteUserId: string,
) {
  const result = await pool.query(
    `
    INSERT INTO restaurant_menus (restaurant_id)
    SELECT r.id
    FROM restaurants r
    JOIN memberships m
      ON m.organization_id = r.organization_id
    WHERE
      r.id = $1
      AND m.appwrite_user_id = $2
      AND m.role IN ('owner', 'admin')
    ON CONFLICT (restaurant_id) DO NOTHING
    RETURNING id
    `,
    [restaurantId, appwriteUserId],
  );

  if (result.rowCount === null) return false;

  // Si le menu existait déjà, on vérifie tout de même
  // que l'utilisateur possède les droits nécessaires.
  if (result.rowCount === 0) {
    const access = await pool.query(
      `
      SELECT rm.id
      FROM restaurant_menus rm
      JOIN restaurants r ON r.id = rm.restaurant_id
      JOIN memberships m
        ON m.organization_id = r.organization_id
      WHERE
        rm.restaurant_id = $1
        AND m.appwrite_user_id = $2
        AND m.role IN ('owner', 'admin')
      `,
      [restaurantId, appwriteUserId],
    );

    return access.rowCount !== 0;
  }

  return true;
}

export async function getRestaurantMenu(
  restaurantId: string,
  appwriteUserId: string,
) {
  const hasAccess = await ensureMenuAccess(
    restaurantId,
    appwriteUserId,
  );

  if (!hasAccess) return null;

  const menuResult = await pool.query(
    `
    SELECT
      rm.id,
      rm.restaurant_id,
      rm.is_published,
      rm.published_at,
      r.name AS restaurant_name,
      r.slug AS restaurant_slug,
      r.default_currency AS currency
    FROM restaurant_menus rm
    JOIN restaurants r ON r.id = rm.restaurant_id
    WHERE rm.restaurant_id = $1
    `,
    [restaurantId],
  );

  if (!menuResult.rows[0]) return null;

  const categoriesResult = await pool.query(
    `
    SELECT
      id,
      name,
      description,
      image_url,
      display_order,
      is_active
    FROM menu_categories
    WHERE restaurant_id = $1
    ORDER BY display_order, name
    `,
    [restaurantId],
  );

  const itemsResult = await pool.query(
    `
    SELECT
      id,
      category_id,
      name,
      description,
      image_url,
      price,
      currency,
      preparation_time_minutes,
      is_available,
      is_active,
      display_order
    FROM menu_items
    WHERE restaurant_id = $1
    ORDER BY display_order, name
    `,
    [restaurantId],
  );

  return {
    ...menuResult.rows[0],
    categories: categoriesResult.rows,
    items: itemsResult.rows,
  };
}

export async function createMenuCategory(
  restaurantId: string,
  appwriteUserId: string,
  input: CreateCategoryInput,
) {
  const hasAccess = await ensureMenuAccess(
    restaurantId,
    appwriteUserId,
  );

  if (!hasAccess) return null;

  const result = await pool.query(
    `
    INSERT INTO menu_categories (
      restaurant_id,
      name,
      description,
      image_url,
      display_order,
      is_active
    )
    VALUES ($1, $2, $3, $4, $5, TRUE)
    RETURNING *
    `,
    [
      restaurantId,
      input.name.trim(),
      input.description ?? null,
      input.imageUrl ?? null,
      input.displayOrder ?? 0,
    ],
  );

  return result.rows[0];
}

export async function createMenuItem(
  restaurantId: string,
  appwriteUserId: string,
  input: CreateMenuItemInput,
) {
  const hasAccess = await ensureMenuAccess(
    restaurantId,
    appwriteUserId,
  );

  if (!hasAccess) return null;

  const result = await pool.query(
    `
    INSERT INTO menu_items (
      restaurant_id,
      category_id,
      name,
      description,
      image_url,
      price,
      currency,
      preparation_time_minutes,
      is_available,
      is_active,
      display_order
    )
    SELECT
      r.id,
      c.id,
      $3,
      $4,
      $5,
      $6,
      r.default_currency,
      $7,
      TRUE,
      TRUE,
      $8
    FROM restaurants r
    JOIN menu_categories c
      ON c.restaurant_id = r.id
      AND c.id = $2
    WHERE r.id = $1
    RETURNING *
    `,
    [
      restaurantId,
      input.categoryId,
      input.name.trim(),
      input.description ?? null,
      input.imageUrl ?? null,
      input.price,
      input.preparationTimeMinutes ?? null,
      input.displayOrder ?? 0,
    ],
  );

  return result.rows[0] ?? null;
}

export async function updateMenuPublication(
  restaurantId: string,
  appwriteUserId: string,
  isPublished: boolean,
) {
  const hasAccess = await ensureMenuAccess(
    restaurantId,
    appwriteUserId,
  );

  if (!hasAccess) return null;

  const result = await pool.query(
    `
    UPDATE restaurant_menus
    SET
      is_published = $2,
      published_at = CASE
        WHEN $2 = TRUE THEN NOW()
        ELSE published_at
      END,
      updated_at = NOW()
    WHERE restaurant_id = $1
    RETURNING *
    `,
    [restaurantId, isPublished],
  );

  return result.rows[0] ?? null;
}
export async function getPublicMenu(slug: string) {
  const restaurantResult = await pool.query(
    `
    SELECT
      r.id,
      r.name,
      r.slug,
      r.default_currency AS currency,
      rm.is_published
    FROM restaurants r
    JOIN restaurant_menus rm
      ON rm.restaurant_id = r.id
    WHERE
      r.slug = $1
      AND r.status = 'active'
      AND rm.is_published = TRUE
    `,
    [slug],
  );

  const restaurant = restaurantResult.rows[0];

  if (!restaurant) return null;

  const categoriesResult = await pool.query(
    `
    SELECT
      id,
      name,
      description,
      image_url,
      display_order
    FROM menu_categories
    WHERE
      restaurant_id = $1
      AND is_active = TRUE
    ORDER BY display_order, name
    `,
    [restaurant.id],
  );

  const itemsResult = await pool.query(
    `
    SELECT
      id,
      category_id,
      name,
      description,
      image_url,
      price,
      currency,
      preparation_time_minutes,
      is_available,
      display_order
    FROM menu_items
    WHERE
      restaurant_id = $1
      AND is_active = TRUE
    ORDER BY display_order, name
    `,
    [restaurant.id],
  );

  return {
    restaurant: {
      name: restaurant.name,
      slug: restaurant.slug,
      currency: restaurant.currency,
    },
    categories: categoriesResult.rows,
    items: itemsResult.rows,
  };
}
