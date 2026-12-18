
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

interface PublicModifierOption {
  id: string;
  name: string;
  price_adjustment: string | number;
  display_order: number;
}

interface PublicModifierGroup {
  id: string;
  name: string;
  selection_type: "single" | "multiple";
  min_selections: number;
  max_selections: number | null;
  is_required: boolean;
  display_order: number;
  options: PublicModifierOption[];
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

interface UpdateCategoryInput {
  name?: string | undefined;
  description?: string | null | undefined;
  imageUrl?: string | null | undefined;
  displayOrder?: number | undefined;
}

interface UpdateMenuItemInput {
  categoryId?: string | undefined;
  name?: string | undefined;
  description?: string | null | undefined;
  imageUrl?: string | null | undefined;
  price?: number | undefined;
  preparationTimeMinutes?: number | null | undefined;
  displayOrder?: number | undefined;
}

export async function updateMenuCategory(
  restaurantId: string,
  categoryId: string,
  appwriteUserId: string,
  input: UpdateCategoryInput,
) {
  const hasAccess = await ensureMenuAccess(restaurantId, appwriteUserId);
  if (!hasAccess) return null;

  const result = await pool.query(
    `
    UPDATE menu_categories
    SET
      name = CASE WHEN $3::boolean THEN $4 ELSE name END,
      description = CASE WHEN $5::boolean THEN $6 ELSE description END,
      image_url = CASE WHEN $7::boolean THEN $8 ELSE image_url END,
      display_order = CASE WHEN $9::boolean THEN $10 ELSE display_order END,
      updated_at = NOW()
    WHERE id = $1 AND restaurant_id = $2 AND is_active = TRUE
    RETURNING *
    `,
    [
      categoryId,
      restaurantId,
      input.name !== undefined,
      input.name ?? null,
      input.description !== undefined,
      input.description ?? null,
      input.imageUrl !== undefined,
      input.imageUrl ?? null,
      input.displayOrder !== undefined,
      input.displayOrder ?? null,
    ],
  );

  return result.rows[0] ?? null;
}

export async function archiveMenuCategory(
  restaurantId: string,
  categoryId: string,
  appwriteUserId: string,
) {
  const hasAccess = await ensureMenuAccess(restaurantId, appwriteUserId);
  if (!hasAccess) return null;

  const result = await pool.query(
    `
    UPDATE menu_categories
    SET is_active = FALSE, updated_at = NOW()
    WHERE id = $1 AND restaurant_id = $2 AND is_active = TRUE
    RETURNING *
    `,
    [categoryId, restaurantId],
  );

  return result.rows[0] ?? null;
}

export async function updateMenuItem(
  restaurantId: string,
  itemId: string,
  appwriteUserId: string,
  input: UpdateMenuItemInput,
) {
  const hasAccess = await ensureMenuAccess(restaurantId, appwriteUserId);
  if (!hasAccess) return null;

  const result = await pool.query(
    `
    UPDATE menu_items AS item
    SET
      category_id = CASE WHEN $3::boolean THEN $4::uuid ELSE item.category_id END,
      name = CASE WHEN $5::boolean THEN $6 ELSE item.name END,
      description = CASE WHEN $7::boolean THEN $8 ELSE item.description END,
      image_url = CASE WHEN $9::boolean THEN $10 ELSE item.image_url END,
      price = CASE WHEN $11::boolean THEN $12 ELSE item.price END,
      preparation_time_minutes = CASE
        WHEN $13::boolean THEN $14
        ELSE item.preparation_time_minutes
      END,
      display_order = CASE WHEN $15::boolean THEN $16 ELSE item.display_order END,
      updated_at = NOW()
    WHERE
      item.id = $1
      AND item.restaurant_id = $2
      AND item.is_active = TRUE
      AND (
        $3::boolean = FALSE
        OR EXISTS (
          SELECT 1
          FROM menu_categories category
          WHERE category.id = $4::uuid
            AND category.restaurant_id = item.restaurant_id
            AND category.is_active = TRUE
        )
      )
    RETURNING item.*
    `,
    [
      itemId,
      restaurantId,
      input.categoryId !== undefined,
      input.categoryId ?? null,
      input.name !== undefined,
      input.name ?? null,
      input.description !== undefined,
      input.description ?? null,
      input.imageUrl !== undefined,
      input.imageUrl ?? null,
      input.price !== undefined,
      input.price ?? null,
      input.preparationTimeMinutes !== undefined,
      input.preparationTimeMinutes ?? null,
      input.displayOrder !== undefined,
      input.displayOrder ?? null,
    ],
  );

  return result.rows[0] ?? null;
}

export async function updateMenuItemAvailability(
  restaurantId: string,
  itemId: string,
  appwriteUserId: string,
  isAvailable: boolean,
) {
  const hasAccess = await ensureMenuAccess(restaurantId, appwriteUserId);
  if (!hasAccess) return null;

  const result = await pool.query(
    `
    UPDATE menu_items
    SET is_available = $3, updated_at = NOW()
    WHERE id = $1 AND restaurant_id = $2 AND is_active = TRUE
    RETURNING *
    `,
    [itemId, restaurantId, isAvailable],
  );

  return result.rows[0] ?? null;
}

export async function archiveMenuItem(
  restaurantId: string,
  itemId: string,
  appwriteUserId: string,
) {
  const hasAccess = await ensureMenuAccess(restaurantId, appwriteUserId);
  if (!hasAccess) return null;

  const result = await pool.query(
    `
    UPDATE menu_items
    SET is_active = FALSE, updated_at = NOW()
    WHERE id = $1 AND restaurant_id = $2 AND is_active = TRUE
    RETURNING *
    `,
    [itemId, restaurantId],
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
      WHERE r.slug = $1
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
      WHERE restaurant_id = $1
        AND is_active = TRUE
      ORDER BY display_order, name
    `,
    [restaurant.id],
  );

  const itemsResult = await pool.query(
    `
      SELECT
        item.id,
        item.category_id,
        item.name,
        item.description,
        item.image_url,
        item.price,
        item.currency,
        item.preparation_time_minutes,
        item.is_available,
        item.display_order
      FROM menu_items item
      INNER JOIN menu_categories category
        ON category.id = item.category_id
        AND category.restaurant_id = item.restaurant_id
        AND category.is_active = TRUE
      WHERE item.restaurant_id = $1
        AND item.is_active = TRUE
      ORDER BY item.display_order, item.name
    `,
    [restaurant.id],
  );

  // Attach customization groups and available options to each item.
  const modifierGroupsResult = await pool.query(
    `
      SELECT
        item.id AS item_id,

        modifier_group.id AS group_id,
        modifier_group.name AS group_name,
        modifier_group.selection_type,
        modifier_group.min_selections,
        modifier_group.max_selections,
        modifier_group.is_required,
        item_modifier_group.display_order AS group_display_order,

        modifier.id AS modifier_id,
        modifier.name AS modifier_name,
        modifier.price_adjustment,
        modifier.display_order AS modifier_display_order

      FROM menu_items item

      INNER JOIN menu_categories category
        ON category.id = item.category_id
        AND category.restaurant_id = item.restaurant_id
        AND category.is_active = TRUE

      INNER JOIN menu_item_modifier_groups item_modifier_group
        ON item_modifier_group.menu_item_id = item.id
        AND item_modifier_group.restaurant_id = item.restaurant_id

      INNER JOIN modifier_groups modifier_group
        ON modifier_group.id = item_modifier_group.modifier_group_id
        AND modifier_group.restaurant_id = item_modifier_group.restaurant_id
        AND modifier_group.is_active = TRUE

      LEFT JOIN modifiers modifier
        ON modifier.group_id = modifier_group.id
        AND modifier.restaurant_id = modifier_group.restaurant_id
        AND modifier.is_available = TRUE

      WHERE item.restaurant_id = $1
        AND item.is_active = TRUE

      ORDER BY
        item.id,
        item_modifier_group.display_order,
        modifier_group.name,
        modifier.display_order,
        modifier.name
    `,
    [restaurant.id],
  );

  const items = itemsResult.rows.map((item) => ({
    ...item,
    modifier_groups: [] as PublicModifierGroup[],
  }));

  const itemsById = new Map(
    items.map((item) => [item.id, item]),
  );

  const groupsByKey = new Map<string, PublicModifierGroup>();

  for (const row of modifierGroupsResult.rows) {
    const item = itemsById.get(row.item_id);

    if (!item) continue;

    const groupKey = `${row.item_id}:${row.group_id}`;

    let group = groupsByKey.get(groupKey);

    if (!group) {
      group = {
        id: row.group_id,
        name: row.group_name,
        selection_type: row.selection_type,
        min_selections: row.min_selections,
        max_selections: row.max_selections,
        is_required: row.is_required,
        display_order: row.group_display_order,
        options: [],
      };

      groupsByKey.set(groupKey, group);
      item.modifier_groups.push(group);
    }

    // A group may have no currently available options.
    if (row.modifier_id) {
      group.options.push({
        id: row.modifier_id,
        name: row.modifier_name,
        price_adjustment: row.price_adjustment,
        display_order: row.modifier_display_order,
      });
    }
  }

  return {
    restaurant: {
      name: restaurant.name,
      slug: restaurant.slug,
      currency: restaurant.currency,
    },
    categories: categoriesResult.rows,
    items,
  };
}



export type MenuImageTarget = "category" | "item";

export async function updateMenuImage(
  restaurantId: string,
  targetId: string,
  targetType: MenuImageTarget,
  appwriteUserId: string,
  imageUrl: string,
) {
  const hasAccess = await ensureMenuAccess(
    restaurantId,
    appwriteUserId,
  );

  if (!hasAccess) return null;

  if (targetType === "category") {
    const result = await pool.query(
      `
      UPDATE menu_categories
      SET image_url = $3, updated_at = NOW()
      WHERE
        id = $1
        AND restaurant_id = $2
        AND is_active = TRUE
      RETURNING id, image_url
      `,
      [targetId, restaurantId, imageUrl],
    );

    return result.rows[0] ?? null;
  }

  const result = await pool.query(
    `
    UPDATE menu_items
    SET image_url = $3, updated_at = NOW()
    WHERE
      id = $1
      AND restaurant_id = $2
      AND is_active = TRUE
    RETURNING id, image_url
    `,
    [targetId, restaurantId, imageUrl],
  );

  return result.rows[0] ?? null;
}
